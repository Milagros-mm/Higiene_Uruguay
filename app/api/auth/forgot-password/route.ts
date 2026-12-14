import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/backend/db/prisma";
import {
  issueOtpCode,
  OTP_PURPOSE_PASSWORD_RESET,
  OTP_TTL_MINUTES,
} from "@/backend/auth/otpService";
import { sendOtpEmail } from "@/backend/auth/otpMailer";
import { AUTH_RATE_LIMITS, checkRateLimit, getClientIp } from "@/backend/auth/rateLimit";

const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Por favor, ingresá un correo electrónico válido."),
});

const GENERIC_SUCCESS_MESSAGE =
  "Si el correo está registrado, te enviamos un código de 6 dígitos que vence en 10 minutos.";

export async function POST(req: Request) {
  try {
    const clientIp = getClientIp(req);
    const ipLimit = await checkRateLimit(
      `auth:otp-request:ip:${clientIp}`,
      AUTH_RATE_LIMITS.otpRequestByIp,
    );

    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "Demasiadas solicitudes. Esperá unos minutos antes de pedir otro código." },
        {
          status: 429,
          headers: { "Retry-After": String(ipLimit.retryAfterSeconds) },
        },
      );
    }

    const body = await req.json();
    const parsed = forgotPasswordSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Ingresá un correo electrónico válido." },
        { status: 400 },
      );
    }

    const normalizedEmail = parsed.data.email.toLowerCase().trim();

    const emailLimit = await checkRateLimit(
      `auth:otp-request:email:${normalizedEmail}`,
      AUTH_RATE_LIMITS.otpRequestByEmail,
    );

    if (!emailLimit.allowed) {
      return NextResponse.json(
        { error: "Ya enviamos varios códigos recientemente. Esperá unos minutos." },
        {
          status: 429,
          headers: { "Retry-After": String(emailLimit.retryAfterSeconds) },
        },
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true, email: true },
    });

    // Never reveal whether the email exists (prevents user enumeration).
    if (user?.email) {
      const { code } = await issueOtpCode(normalizedEmail, OTP_PURPOSE_PASSWORD_RESET);
      await sendOtpEmail({
        to: user.email,
        code,
        expiresMinutes: OTP_TTL_MINUTES,
      });
    }

    return NextResponse.json({
      success: true,
      message: GENERIC_SUCCESS_MESSAGE,
    });
  } catch (error) {
    console.error("Error en recuperación de contraseña:", error);
    return NextResponse.json(
      { error: "Ocurrió un error al procesar la solicitud. Por favor, intentá nuevamente." },
      { status: 500 },
    );
  }
}
