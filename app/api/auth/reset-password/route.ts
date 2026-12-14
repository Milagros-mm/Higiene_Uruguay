import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/backend/db/prisma";
import {
  BCRYPT_SALT_ROUNDS,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  validatePasswordForStorage,
} from "@/backend/auth/passwordPolicy";
import { OTP_PURPOSE_PASSWORD_RESET, verifyAndConsumeOtpCode } from "@/backend/auth/otpService";
import { AUTH_RATE_LIMITS, checkRateLimit, getClientIp } from "@/backend/auth/rateLimit";

const resetPasswordSchema = z
  .object({
    email: z.string().trim().email("Ingresá un correo electrónico válido."),
    code: z
      .string()
      .trim()
      .regex(/^\d{6}$/, "Ingresá el código de 6 dígitos enviado a tu correo."),
    newPassword: z
      .string()
      .min(
        MIN_PASSWORD_LENGTH,
        `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
      )
      .max(
        MAX_PASSWORD_LENGTH,
        `La contraseña no puede superar los ${MAX_PASSWORD_LENGTH} caracteres.`,
      ),
    confirmPassword: z.string().min(1, "Confirmá tu nueva contraseña."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Las contraseñas no coinciden.",
    path: ["confirmPassword"],
  });

export async function POST(req: Request) {
  try {
    const clientIp = getClientIp(req);
    const ipLimit = await checkRateLimit(
      `auth:otp-verify:ip:${clientIp}`,
      AUTH_RATE_LIMITS.otpVerifyByIp,
    );

    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "Demasiados intentos. Esperá unos minutos e intentá nuevamente." },
        {
          status: 429,
          headers: { "Retry-After": String(ipLimit.retryAfterSeconds) },
        },
      );
    }

    const body = await req.json();
    const parsed = resetPasswordSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos." },
        { status: 400 },
      );
    }

    const { email, code, newPassword } = parsed.data;
    const normalizedEmail = email.toLowerCase().trim();

    const passwordCheck = await validatePasswordForStorage(newPassword);
    if (!passwordCheck.valid) {
      return NextResponse.json({ error: passwordCheck.error }, { status: 400 });
    }

    const otpResult = await verifyAndConsumeOtpCode(
      normalizedEmail,
      code,
      OTP_PURPOSE_PASSWORD_RESET,
    );

    if (!otpResult.ok) {
      const status = otpResult.reason === "LOCKED" ? 429 : 400;
      return NextResponse.json({ error: otpResult.message }, { status });
    }

    const hashedPassword = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);

    await prisma.user.update({
      where: { email: normalizedEmail },
      data: { password: hashedPassword },
    });

    return NextResponse.json({
      success: true,
      message: "Tu contraseña se actualizó correctamente. Ya podés iniciar sesión.",
    });
  } catch (error) {
    console.error("Error al restablecer contraseña:", error);
    return NextResponse.json(
      { error: "No se pudo restablecer la contraseña. Intentá nuevamente." },
      { status: 500 },
    );
  }
}
