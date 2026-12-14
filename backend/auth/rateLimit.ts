import { prisma } from "@/backend/db/prisma";

export interface RateLimitConfig {
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export interface RateLimitStore {
  increment: (
    key: string,
    windowMs: number,
    now: Date,
  ) => Promise<{ count: number; resetAt: Date }>;
}

const MS_PER_SECOND = 1000;
const FIFTEEN_MINUTES_MS = 15 * 60 * MS_PER_SECOND;

export const AUTH_RATE_LIMITS = {
  loginByEmail: { limit: 10, windowMs: FIFTEEN_MINUTES_MS },
  registerByIp: { limit: 5, windowMs: FIFTEEN_MINUTES_MS },
  otpRequestByIp: { limit: 5, windowMs: FIFTEEN_MINUTES_MS },
  otpRequestByEmail: { limit: 3, windowMs: FIFTEEN_MINUTES_MS },
  otpVerifyByIp: { limit: 10, windowMs: FIFTEEN_MINUTES_MS },
} as const satisfies Record<string, RateLimitConfig>;

/**
 * In-memory store for deterministic unit tests and fallback when DB is unavailable.
 */
export function createMemoryRateLimitStore(): RateLimitStore {
  const buckets = new Map<string, { count: number; resetAt: Date }>();

  return {
    async increment(key: string, windowMs: number, now: Date) {
      const existing = buckets.get(key);
      if (!existing || existing.resetAt.getTime() <= now.getTime()) {
        const next = { count: 1, resetAt: new Date(now.getTime() + windowMs) };
        buckets.set(key, next);
        return next;
      }

      const next = { count: existing.count + 1, resetAt: existing.resetAt };
      buckets.set(key, next);
      return next;
    },
  };
}

const fallbackMemoryStore = createMemoryRateLimitStore();

/**
 * PostgreSQL-backed store so rate limiting remains consistent across serverless instances.
 */
const prismaRateLimitStore: RateLimitStore = {
  async increment(key: string, windowMs: number, now: Date) {
    const newResetAt = new Date(now.getTime() + windowMs);

    try {
      const existing = await prisma.rateLimitBucket.findUnique({ where: { key } });

      if (!existing || existing.resetAt.getTime() <= now.getTime()) {
        const upserted = await prisma.rateLimitBucket.upsert({
          where: { key },
          create: { key, count: 1, resetAt: newResetAt },
          update: { count: 1, resetAt: newResetAt },
        });
        return { count: upserted.count, resetAt: upserted.resetAt };
      }

      const updated = await prisma.rateLimitBucket.update({
        where: { key },
        data: { count: { increment: 1 } },
      });
      return { count: updated.count, resetAt: updated.resetAt };
    } catch (error) {
      console.warn("Falling back to in-memory rate limit store:", error);
      return fallbackMemoryStore.increment(key, windowMs, now);
    }
  },
};

export async function checkRateLimit(
  key: string,
  config: RateLimitConfig,
  store: RateLimitStore = prismaRateLimitStore,
  now: Date = new Date(),
): Promise<RateLimitResult> {
  const bucket = await store.increment(key, config.windowMs, now);
  const remaining = Math.max(0, config.limit - bucket.count);
  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((bucket.resetAt.getTime() - now.getTime()) / MS_PER_SECOND),
  );

  return {
    allowed: bucket.count <= config.limit,
    remaining,
    retryAfterSeconds,
  };
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return "unknown";
}
