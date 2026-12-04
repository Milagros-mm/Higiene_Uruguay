import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";

const SYNC_KEY_HEADER = "x-sync-key";

/**
 * Verifies the machine-to-machine X-Sync-Key header using constant-time comparison
 * to prevent timing attacks.
 */
export function verifySyncRequest(request: NextRequest): NextResponse | null {
  const expectedKey = process.env.SYNC_API_KEY?.trim();
  if (!expectedKey) {
    console.error("SYNC_API_KEY is not configured in environment variables");
    return NextResponse.json(
      { error: "Servicio de sincronización no configurado" },
      { status: 503 },
    );
  }

  const providedKey = request.headers.get(SYNC_KEY_HEADER)?.trim() || "";
  if (!providedKey) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const expectedBuffer = Buffer.from(expectedKey, "utf8");
  const providedBuffer = Buffer.from(providedKey, "utf8");

  if (expectedBuffer.length !== providedBuffer.length) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  if (!crypto.timingSafeEqual(expectedBuffer, providedBuffer)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  return null;
}
