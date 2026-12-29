import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/backend/db/prisma";
import {
  isSuperAdminRole,
  requireSuperAdmin,
  ROLE_ADMIN,
  ROLE_SUPER_ADMIN,
} from "@/backend/auth/requireAdmin";
import {
  BCRYPT_SALT_ROUNDS,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  validatePasswordForStorage,
} from "@/backend/auth/passwordPolicy";

export const dynamic = "force-dynamic";

const createPanelUserSchema = z.object({
  name: z.string().trim().min(2, "Ingresá nombre y apellido").max(120),
  email: z.string().trim().email("Ingresá un correo válido").max(160),
  role: z.enum([ROLE_ADMIN, ROLE_SUPER_ADMIN]).default(ROLE_ADMIN),
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`)
    .max(MAX_PASSWORD_LENGTH),
});

export async function GET() {
  const { user, errorResponse } = await requireSuperAdmin();
  if (errorResponse) return errorResponse;

  try {
    const users = await prisma.user.findMany({
      where: {
        role: { in: [ROLE_SUPER_ADMIN, ROLE_ADMIN] },
        deletedAt: null,
      },
      orderBy: [{ role: "desc" }, { createdAt: "asc" }],
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      users,
      currentUserId: user.id,
      canManageUsers: isSuperAdminRole(user.role),
    });
  } catch (error) {
    console.error("Error listing panel users:", error);
    return NextResponse.json({ error: "Error al obtener usuarios del panel" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const { errorResponse } = await requireSuperAdmin();
  if (errorResponse) return errorResponse;

  try {
    const rawBody = await request.json().catch(() => null);
    const parsed = createPanelUserSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 },
      );
    }

    const { name, email, role, password } = parsed.data;
    const normalizedEmail = email.toLowerCase().trim();

    const passwordCheck = await validatePasswordForStorage(password);
    if (!passwordCheck.valid) {
      return NextResponse.json({ error: passwordCheck.error }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true, role: true },
    });

    if (existing && (existing.role === ROLE_ADMIN || existing.role === ROLE_SUPER_ADMIN)) {
      return NextResponse.json(
        { error: "Ya existe un usuario del panel con ese correo electrónico." },
        { status: 409 },
      );
    }

    const created = existing
      ? await prisma.user.update({
          where: { id: existing.id },
          data: { name, role, password: hashedPassword },
          select: { id: true, name: true, email: true, role: true, createdAt: true },
        })
      : await prisma.user.create({
          data: { name, email: normalizedEmail, role, password: hashedPassword },
          select: { id: true, name: true, email: true, role: true, createdAt: true },
        });

    return NextResponse.json({ user: created }, { status: 201 });
  } catch (error) {
    console.error("Error creating panel user:", error);
    return NextResponse.json({ error: "No se pudo crear el usuario" }, { status: 500 });
  }
}
