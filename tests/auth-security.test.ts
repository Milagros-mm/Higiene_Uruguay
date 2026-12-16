import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import proxyMiddleware from "../proxy";
import { verifyAdminAccess, verifySuperAdminAccess } from "../backend/auth/requireAdmin";
import { evaluateRouteAccess } from "../backend/auth/siteAccess";
import { isPasswordBreached, validatePasswordStrength } from "../backend/auth/passwordPolicy";
import {
  getOtpSecret,
  issueOtpCode,
  OTP_MAX_ATTEMPTS,
  OTP_PURPOSE_PASSWORD_RESET,
  OTP_TTL_MINUTES,
  OtpRecord,
  OtpRepository,
  verifyAndConsumeOtpCode,
} from "../backend/auth/otpService";
import { checkRateLimit, createMemoryRateLimitStore } from "../backend/auth/rateLimit";

function createInMemoryOtpRepo(): OtpRepository {
  const records: OtpRecord[] = [];
  let seq = 1;

  return {
    async invalidateActive(email, purpose, now) {
      for (const r of records) {
        if (r.email === email && r.purpose === purpose && !r.usedAt && !r.lockedAt) {
          r.usedAt = now;
        }
      }
    },
    async create(data) {
      const record: OtpRecord = {
        id: `otp_${seq++}`,
        email: data.email,
        purpose: data.purpose,
        codeHash: data.codeHash,
        attempts: 0,
        maxAttempts: data.maxAttempts,
        expiresAt: data.expiresAt,
        usedAt: null,
        lockedAt: null,
        createdAt: new Date(Date.now() + seq),
      };
      records.push(record);
      return record;
    },
    async findLatestActive(email, purpose) {
      const matching = records.filter((r) => r.email === email && r.purpose === purpose);
      return matching.length > 0 ? matching[matching.length - 1] : null;
    },
    async incrementAttempts(id, shouldLock, now) {
      const rec = records.find((r) => r.id === id);
      if (!rec) return;
      rec.attempts += 1;
      if (shouldLock) {
        rec.lockedAt = now;
      }
    },
    async consumeAtomically(id, now) {
      const rec = records.find((r) => r.id === id);
      if (!rec || rec.usedAt || rec.lockedAt) return false;
      rec.usedAt = now;
      return true;
    },
  };
}

test("verifyAdminAccess rejects unauthenticated requests with 401", async () => {
  const result = await verifyAdminAccess(null, async () => null);
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.status, 401);
  }
});

test("verifyAdminAccess rejects forged or revoked ADMIN role against DB with 403", async () => {
  const result = await verifyAdminAccess({ id: "user_1", role: "ADMIN" }, async () => ({
    id: "user_1",
    email: "user@test.com",
    name: "User",
    role: "CUSTOMER",
  }));
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.status, 403);
  }
});

test("verifyAdminAccess allows user confirmed as ADMIN or SUPER_ADMIN in DB", async () => {
  const adminResult = await verifyAdminAccess({ id: "admin_1", role: "ADMIN" }, async () => ({
    id: "admin_1",
    email: "admin@test.com",
    name: "Admin",
    role: "ADMIN",
  }));
  assert.equal(adminResult.ok, true);

  const superResult = await verifyAdminAccess({ id: "super_1", role: "SUPER_ADMIN" }, async () => ({
    id: "super_1",
    email: "super@test.com",
    name: "Super Admin",
    role: "SUPER_ADMIN",
  }));
  assert.equal(superResult.ok, true);
});

test("verifySuperAdminAccess rejects ADMIN managers with 403 and allows only SUPER_ADMIN", async () => {
  const managerResult = await verifySuperAdminAccess(
    { id: "admin_1", role: "ADMIN" },
    async () => ({
      id: "admin_1",
      email: "manager@test.com",
      name: "Manager",
      role: "ADMIN",
    }),
  );
  assert.equal(managerResult.ok, false);
  if (!managerResult.ok) {
    assert.equal(managerResult.status, 403);
  }

  const superResult = await verifySuperAdminAccess(
    { id: "super_1", role: "SUPER_ADMIN" },
    async () => ({
      id: "super_1",
      email: "super@test.com",
      name: "Super Admin",
      role: "SUPER_ADMIN",
    }),
  );
  assert.equal(superResult.ok, true);
});

test("validatePasswordStrength enforces minimum 8 characters and rejects common passwords", () => {
  assert.equal(validatePasswordStrength("abc1234").valid, false);
  assert.equal(validatePasswordStrength("12345678").valid, false);
  assert.equal(validatePasswordStrength("password123").valid, false);
  assert.equal(validatePasswordStrength("HigieneSeguro#2026!").valid, true);
});

test("isPasswordBreached uses HIBP k-Anonymity prefix and detects leaked hashes", async () => {
  const testPassword = "UniqueBreachedPassword!99";
  const sha1 = crypto.createHash("sha1").update(testPassword).digest("hex").toUpperCase();
  const prefix = sha1.slice(0, 5);
  const suffix = sha1.slice(5);

  let requestedUrl = "";
  const mockFetch = (async (input: string | URL | Request) => {
    requestedUrl = String(input);
    return new Response(`00000000000000000000000000000000000:0\n${suffix}:42\n`, { status: 200 });
  }) as typeof fetch;

  const breached = await isPasswordBreached(testPassword, mockFetch);
  assert.equal(breached, true);
  assert.ok(requestedUrl.endsWith(`/range/${prefix}`));
  assert.ok(!requestedUrl.includes(suffix));
});

test("OTP expires after TTL minutes", async () => {
  const repo = createInMemoryOtpRepo();
  const t0 = new Date("2026-12-14T18:00:00Z");
  const { code } = await issueOtpCode("client@test.com", OTP_PURPOSE_PASSWORD_RESET, repo, t0);

  const afterExpiry = new Date(t0.getTime() + (OTP_TTL_MINUTES + 1) * 60 * 1000);
  const result = await verifyAndConsumeOtpCode(
    "client@test.com",
    code,
    OTP_PURPOSE_PASSWORD_RESET,
    repo,
    afterExpiry,
  );
  assert.equal(result.ok, false);
});

test("OTP works only once and cannot be reused", async () => {
  const repo = createInMemoryOtpRepo();
  const t0 = new Date("2026-12-14T18:00:00Z");
  const { code } = await issueOtpCode("client@test.com", OTP_PURPOSE_PASSWORD_RESET, repo, t0);

  const first = await verifyAndConsumeOtpCode(
    "client@test.com",
    code,
    OTP_PURPOSE_PASSWORD_RESET,
    repo,
    new Date(t0.getTime() + 60_000),
  );
  assert.equal(first.ok, true);

  const second = await verifyAndConsumeOtpCode(
    "client@test.com",
    code,
    OTP_PURPOSE_PASSWORD_RESET,
    repo,
    new Date(t0.getTime() + 120_000),
  );
  assert.equal(second.ok, false);
});

test("OTP locks permanently after max failed attempts", async () => {
  const repo = createInMemoryOtpRepo();
  const t0 = new Date("2026-12-14T18:00:00Z");
  const { code } = await issueOtpCode("client@test.com", OTP_PURPOSE_PASSWORD_RESET, repo, t0);
  const wrongCode = code === "000000" ? "999999" : "000000";

  for (let i = 0; i < OTP_MAX_ATTEMPTS; i++) {
    const attempt = await verifyAndConsumeOtpCode(
      "client@test.com",
      wrongCode,
      OTP_PURPOSE_PASSWORD_RESET,
      repo,
      new Date(t0.getTime() + (i + 1) * 1000),
    );
    assert.equal(attempt.ok, false);
    if (i === OTP_MAX_ATTEMPTS - 1 && !attempt.ok) {
      assert.equal(attempt.reason, "LOCKED");
    }
  }

  // Even the valid code must fail once locked.
  const validAfterLock = await verifyAndConsumeOtpCode(
    "client@test.com",
    code,
    OTP_PURPOSE_PASSWORD_RESET,
    repo,
    new Date(t0.getTime() + 60_000),
  );
  assert.equal(validAfterLock.ok, false);
  if (!validAfterLock.ok) {
    assert.equal(validAfterLock.reason, "LOCKED");
  }
});

test("checkRateLimit blocks requests over limit and resets after window", async () => {
  const store = createMemoryRateLimitStore();
  const config = { limit: 2, windowMs: 60_000 };
  const t0 = new Date("2026-12-14T18:00:00Z");

  const r1 = await checkRateLimit("ip:1.2.3.4", config, store, t0);
  const r2 = await checkRateLimit("ip:1.2.3.4", config, store, new Date(t0.getTime() + 1000));
  const r3 = await checkRateLimit("ip:1.2.3.4", config, store, new Date(t0.getTime() + 2000));

  assert.equal(r1.allowed, true);
  assert.equal(r2.allowed, true);
  assert.equal(r3.allowed, false);

  const afterWindow = await checkRateLimit(
    "ip:1.2.3.4",
    config,
    store,
    new Date(t0.getTime() + 61_000),
  );
  assert.equal(afterWindow.allowed, true);
});

test("evaluateRouteAccess blocks public store and APIs in private mode except login, sync, health, and admins", () => {
  assert.deepEqual(evaluateRouteAccess({ pathname: "/", isLoggedIn: false, isPrivateMode: true }), {
    action: "redirect_login",
  });
  assert.deepEqual(
    evaluateRouteAccess({ pathname: "/registro", isLoggedIn: false, isPrivateMode: true }),
    { action: "redirect_login" },
  );
  assert.deepEqual(
    evaluateRouteAccess({
      pathname: "/catalogo",
      isLoggedIn: true,
      role: "CUSTOMER",
      isPrivateMode: true,
    }),
    { action: "redirect_login" },
  );
  assert.deepEqual(
    evaluateRouteAccess({ pathname: "/api/catalog", isLoggedIn: false, isPrivateMode: true }),
    {
      action: "deny_api",
      status: 401,
      message: "Tienda en preparación. Iniciá sesión como administrador.",
    },
  );
  assert.deepEqual(
    evaluateRouteAccess({ pathname: "/api/sync/products", isLoggedIn: false, isPrivateMode: true }),
    { action: "allow" },
  );
  assert.deepEqual(
    evaluateRouteAccess({ pathname: "/api/health", isLoggedIn: false, isPrivateMode: true }),
    { action: "allow" },
  );
  assert.deepEqual(
    evaluateRouteAccess({ pathname: "/login", isLoggedIn: false, isPrivateMode: true }),
    { action: "allow" },
  );
  assert.deepEqual(
    evaluateRouteAccess({
      pathname: "/",
      isLoggedIn: true,
      role: "SUPER_ADMIN",
      isPrivateMode: true,
    }),
    { action: "allow" },
  );
  assert.deepEqual(
    evaluateRouteAccess({
      pathname: "/admin/productos",
      isLoggedIn: true,
      role: "ADMIN",
      isPrivateMode: true,
    }),
    { action: "allow" },
  );
});

test("proxy middleware initializes cleanly without circular authConfig TDZ error", () => {
  assert.equal(typeof proxyMiddleware, "function");
});

test("getOtpSecret throws in production when AUTH_SECRET is missing", () => {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevAuthSecret = process.env.AUTH_SECRET;
  const envMut = process.env as Record<string, string | undefined>;

  try {
    envMut.NODE_ENV = "production";
    delete envMut.AUTH_SECRET;
    assert.throws(() => getOtpSecret(), /AUTH_SECRET/);

    envMut.AUTH_SECRET = "test-prod-secret";
    assert.equal(getOtpSecret(), "test-prod-secret");
  } finally {
    if (prevNodeEnv === undefined) {
      delete envMut.NODE_ENV;
    } else {
      envMut.NODE_ENV = prevNodeEnv;
    }
    if (prevAuthSecret === undefined) {
      delete envMut.AUTH_SECRET;
    } else {
      envMut.AUTH_SECRET = prevAuthSecret;
    }
  }
});
