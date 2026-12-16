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
import { AUTH_RATE_LIMITS, checkRateLimit, getClientIp } from "@/backend/auth/rateLimit";

const registerSchema = z
  .object({
    name: z.string().trim().min(2, "El nombre y apellido debe tener al menos 2 caracteres"),
    email: z.string().trim().email("Ingresá un correo electrónico válido"),
    phone: z.string().trim().max(40).optional(),
    password: z
      .string()
      .min(
        MIN_PASSWORD_LENGTH,
        `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`,
      )
      .max(
        MAX_PASSWORD_LENGTH,
        `La contraseña no puede superar los ${MAX_PASSWORD_LENGTH} caracteres`,
      ),
    confirmPassword: z.string().min(1, "Confirmá tu contraseña"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

export async function POST(req: Request) {
  try {
    if (process.env.SITE_PRIVATE_MODE === "true") {
      return NextResponse.json(
        { error: "El registro público está temporalmente deshabilitado." },
        { status: 403 },
      );
    }

    const clientIp = getClientIp(req);
    const ipLimit = await checkRateLimit(
      `auth:register:ip:${clientIp}`,
      AUTH_RATE_LIMITS.registerByIp,
    );

    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "Demasiados intentos de registro. Esperá unos minutos e intentá nuevamente." },
        {
          status: 429,
          headers: { "Retry-After": String(ipLimit.retryAfterSeconds) },
        },
      );
    }

    const body = await req.json();
    const result = registerSchema.safeParse(body);

    if (!result.success) {
      const errorMsg = result.error.issues[0]?.message || "Datos inválidos";
      return NextResponse.json({ error: errorMsg }, { status: 400 });
    }

    const { name, email, phone, password } = result.data;
    const normalizedEmail = email.toLowerCase().trim();

    const passwordCheck = await validatePasswordForStorage(password);
    if (!passwordCheck.valid) {
      return NextResponse.json({ error: passwordCheck.error }, { status: 400 });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "Ya existe una cuenta registrada con este correo electrónico." },
        { status: 409 },
      );
    }

    const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

    const newUser = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        phone: phone?.trim() || null,
        password: hashedPassword,
        role: "CUSTOMER",
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "¡Cuenta creada con éxito!",
        user: newUser,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Error registrando usuario:", error);
    return NextResponse.json(
      { error: "Ocurrió un error al procesar el registro. Por favor, intentá nuevamente." },
      { status: 500 },
    );
  }
}
