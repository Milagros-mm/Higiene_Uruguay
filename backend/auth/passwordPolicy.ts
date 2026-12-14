import crypto from "node:crypto";

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 128;
export const BCRYPT_SALT_ROUNDS = 12;

const HIBP_RANGE_URL = "https://api.pwnedpasswords.com/range/";
const HIBP_PREFIX_LENGTH = 5;
const HIBP_TIMEOUT_MS = 2500;

// Offline denylist of commonly breached or trivial passwords for immediate rejection.
const COMMON_BREACHED_PASSWORDS = new Set([
  "12345678",
  "123456789",
  "1234567890",
  "password",
  "password1",
  "password123",
  "qwerty123",
  "qwertyuiop",
  "admin123",
  "admin1234",
  "letmein1",
  "welcome1",
  "iloveyou",
  "abc12345",
  "00000000",
  "11111111",
  "contraseña",
  "contrasena",
  "higiene123",
  "higieneuruguay",
]);

export interface PasswordValidationResult {
  valid: boolean;
  error?: string;
}

export function validatePasswordStrength(password: string): PasswordValidationResult {
  if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
    return {
      valid: false,
      error: `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
    };
  }

  if (password.length > MAX_PASSWORD_LENGTH) {
    return {
      valid: false,
      error: `La contraseña no puede superar los ${MAX_PASSWORD_LENGTH} caracteres.`,
    };
  }

  if (COMMON_BREACHED_PASSWORDS.has(password.toLowerCase())) {
    return {
      valid: false,
      error: "Esta contraseña es demasiado común o fue filtrada. Elegí una más segura.",
    };
  }

  return { valid: true };
}

/**
 * Checks whether a password appears in known public breaches using the
 * Have I Been Pwned k-Anonymity API (only the first 5 chars of SHA-1 are sent).
 * Fails open on network errors/timeouts after local checks already passed.
 */
export async function isPasswordBreached(
  password: string,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  if (COMMON_BREACHED_PASSWORDS.has(password.toLowerCase())) {
    return true;
  }

  const sha1 = crypto.createHash("sha1").update(password).digest("hex").toUpperCase();
  const prefix = sha1.slice(0, HIBP_PREFIX_LENGTH);
  const suffix = sha1.slice(HIBP_PREFIX_LENGTH);

  try {
    const response = await fetchImpl(`${HIBP_RANGE_URL}${prefix}`, {
      method: "GET",
      headers: {
        "Add-Padding": "true",
        "User-Agent": "HigieneUruguay-Ecommerce-Auth",
      },
      signal: AbortSignal.timeout(HIBP_TIMEOUT_MS),
    });

    if (!response.ok) {
      return false;
    }

    const body = await response.text();
    for (const line of body.split(/\r?\n/)) {
      const [hashSuffix, countStr] = line.split(":");
      if (hashSuffix?.trim().toUpperCase() === suffix) {
        const count = Number.parseInt(countStr?.trim() ?? "0", 10);
        return Number.isFinite(count) && count > 0;
      }
    }

    return false;
  } catch (error) {
    console.warn("HIBP password breach check skipped due to network/timeout:", error);
    return false;
  }
}

export async function validatePasswordForStorage(
  password: string,
  fetchImpl: typeof fetch = fetch,
): Promise<PasswordValidationResult> {
  const strength = validatePasswordStrength(password);
  if (!strength.valid) {
    return strength;
  }

  const breached = await isPasswordBreached(password, fetchImpl);
  if (breached) {
    return {
      valid: false,
      error: "Esta contraseña apareció en filtraciones de datos conocidas. Elegí otra diferente.",
    };
  }

  return { valid: true };
}
