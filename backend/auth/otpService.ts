import crypto from "node:crypto";
import { prisma } from "@/backend/db/prisma";

export const OTP_PURPOSE_PASSWORD_RESET = "PASSWORD_RESET";
export const OTP_CODE_LENGTH = 6;
export const OTP_TTL_MINUTES = 10;
export const OTP_MAX_ATTEMPTS = 5;

const OTP_MIN_VALUE = 100000;
const OTP_MAX_VALUE_EXCLUSIVE = 1000000;
const MS_PER_MINUTE = 60 * 1000;
const OTP_SCRYPT_KEY_LENGTH = 32;

export interface OtpRecord {
  id: string;
  email: string;
  purpose: string;
  codeHash: string;
  attempts: number;
  maxAttempts: number;
  expiresAt: Date;
  usedAt: Date | null;
  lockedAt: Date | null;
  createdAt: Date;
}

export interface OtpRepository {
  invalidateActive: (email: string, purpose: string, now: Date) => Promise<void>;
  create: (data: {
    email: string;
    purpose: string;
    codeHash: string;
    maxAttempts: number;
    expiresAt: Date;
  }) => Promise<OtpRecord>;
  findLatestActive: (email: string, purpose: string) => Promise<OtpRecord | null>;
  incrementAttempts: (id: string, shouldLock: boolean, now: Date) => Promise<void>;
  consumeAtomically: (id: string, now: Date) => Promise<boolean>;
}

export type VerifyOtpResult =
  { ok: true } | { ok: false; reason: "INVALID_OR_EXPIRED" | "LOCKED"; message: string };

export function getOtpSecret(): string {
  const secret = process.env.AUTH_SECRET?.trim();
  if (secret) {
    return secret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET environment variable is required in production");
  }
  return "dev-only-local-otp-secret";
}

export function hashOtpCode(email: string, purpose: string, code: string): string {
  const salt = `${getOtpSecret()}:${email.toLowerCase().trim()}:${purpose}`;
  return crypto.scryptSync(code.trim(), salt, OTP_SCRYPT_KEY_LENGTH).toString("hex");
}

function timingSafeHexEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function generateNumericOtpCode(): string {
  return String(crypto.randomInt(OTP_MIN_VALUE, OTP_MAX_VALUE_EXCLUSIVE));
}

const prismaOtpRepository: OtpRepository = {
  async invalidateActive(email: string, purpose: string, now: Date) {
    await prisma.otpCode.updateMany({
      where: {
        email,
        purpose,
        usedAt: null,
        lockedAt: null,
      },
      data: { usedAt: now },
    });
  },

  async create(data) {
    return prisma.otpCode.create({ data });
  },

  async findLatestActive(email: string, purpose: string) {
    return prisma.otpCode.findFirst({
      where: { email, purpose },
      orderBy: { createdAt: "desc" },
    });
  },

  async incrementAttempts(id: string, shouldLock: boolean, now: Date) {
    await prisma.otpCode.update({
      where: { id },
      data: {
        attempts: { increment: 1 },
        ...(shouldLock ? { lockedAt: now } : {}),
      },
    });
  },

  async consumeAtomically(id: string, now: Date) {
    const result = await prisma.otpCode.updateMany({
      where: {
        id,
        usedAt: null,
        lockedAt: null,
      },
      data: { usedAt: now },
    });
    return result.count === 1;
  },
};

export async function issueOtpCode(
  email: string,
  purpose: string = OTP_PURPOSE_PASSWORD_RESET,
  repo: OtpRepository = prismaOtpRepository,
  now: Date = new Date(),
): Promise<{ code: string; expiresAt: Date }> {
  const normalizedEmail = email.toLowerCase().trim();
  const code = generateNumericOtpCode();
  const codeHash = hashOtpCode(normalizedEmail, purpose, code);
  const expiresAt = new Date(now.getTime() + OTP_TTL_MINUTES * MS_PER_MINUTE);

  await repo.invalidateActive(normalizedEmail, purpose, now);
  await repo.create({
    email: normalizedEmail,
    purpose,
    codeHash,
    maxAttempts: OTP_MAX_ATTEMPTS,
    expiresAt,
  });

  return { code, expiresAt };
}

export async function verifyAndConsumeOtpCode(
  email: string,
  code: string,
  purpose: string = OTP_PURPOSE_PASSWORD_RESET,
  repo: OtpRepository = prismaOtpRepository,
  now: Date = new Date(),
): Promise<VerifyOtpResult> {
  const normalizedEmail = email.toLowerCase().trim();
  const trimmedCode = code.trim();

  if (!/^\d{6}$/.test(trimmedCode)) {
    return {
      ok: false,
      reason: "INVALID_OR_EXPIRED",
      message: "El código ingresado no es válido o expiró.",
    };
  }

  const record = await repo.findLatestActive(normalizedEmail, purpose);
  if (!record || record.usedAt) {
    return {
      ok: false,
      reason: "INVALID_OR_EXPIRED",
      message: "El código ingresado no es válido o expiró.",
    };
  }

  if (record.lockedAt || record.attempts >= record.maxAttempts) {
    return {
      ok: false,
      reason: "LOCKED",
      message: "Código bloqueado por demasiados intentos fallidos. Solicitá uno nuevo.",
    };
  }

  if (record.expiresAt.getTime() <= now.getTime()) {
    return {
      ok: false,
      reason: "INVALID_OR_EXPIRED",
      message: "El código venció. Solicitá uno nuevo para continuar.",
    };
  }

  const expectedHash = hashOtpCode(normalizedEmail, purpose, trimmedCode);
  if (!timingSafeHexEqual(record.codeHash, expectedHash)) {
    const nextAttempts = record.attempts + 1;
    const shouldLock = nextAttempts >= record.maxAttempts;
    await repo.incrementAttempts(record.id, shouldLock, now);

    if (shouldLock) {
      return {
        ok: false,
        reason: "LOCKED",
        message: "Código bloqueado por demasiados intentos fallidos. Solicitá uno nuevo.",
      };
    }

    return {
      ok: false,
      reason: "INVALID_OR_EXPIRED",
      message: "El código ingresado es incorrecto.",
    };
  }

  const consumed = await repo.consumeAtomically(record.id, now);
  if (!consumed) {
    return {
      ok: false,
      reason: "INVALID_OR_EXPIRED",
      message: "Este código ya fue utilizado. Solicitá uno nuevo.",
    };
  }

  return { ok: true };
}
