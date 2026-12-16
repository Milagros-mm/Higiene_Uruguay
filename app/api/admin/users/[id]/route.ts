import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/backend/db/prisma";
import {
  requireSuperAdmin,
  ROLE_ADMIN,
  ROLE_CUSTOMER,
  ROLE_SUPER_ADMIN,
} from "@/backend/auth/requireAdmin";
import {
  BCRYPT_SALT_ROUNDS,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  validatePasswordForStorage,
} from "@/backend/auth/passwordPolicy";

export const dynamic = "force-dynamic";

const updatePanelUserSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  role: z.enum([ROLE_ADMIN, ROLE_SUPER_ADMIN, ROLE_CUSTOMER]).optional(),
  password: z.string().min(MIN_PASSWORD_LENGTH).max(MAX_PASSWORD_LENGTH).optional(),
});

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user: actor, errorResponse } = await requireSuperAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const rawBody = await request.json().catch(() => null);
    const parsed = updatePanelUserSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 },
      );
    }

    const target = await prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true },
    });
    if (!target) {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
    }

    if (target.id === actor.id && parsed.data.role && parsed.data.role !== ROLE_SUPER_ADMIN) {
      return NextResponse.json(
        { error: "No podés quitar el rol de Super Administrador a tu propia cuenta." },
        { status: 400 },
      );
    }

    const updateData: { name?: string; role?: string; password?: string } = {};
    if (parsed.data.name) updateData.name = parsed.data.name;
    if (parsed.data.role) updateData.role = parsed.data.role;

    if (parsed.data.password) {
      const passwordCheck = await validatePasswordForStorage(parsed.data.password);
      if (!passwordCheck.valid) {
        return NextResponse.json({ error: passwordCheck.error }, { status: 400 });
      }
      updateData.password = await bcrypt.hash(parsed.data.password, BCRYPT_SALT_ROUNDS);
    }

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });

    return NextResponse.json({ user: updated });
  } catch (error) {
    console.error("Error updating panel user:", error);
    return NextResponse.json({ error: "No se pudo actualizar el usuario" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { user: actor, errorResponse } = await requireSuperAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    if (id === actor.id) {
      return NextResponse.json(
        { error: "No podés quitar el acceso de tu propia cuenta." },
        { status: 400 },
      );
    }

    const target = await prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true },
    });
    if (!target) {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
    }

    if (target.role === ROLE_SUPER_ADMIN) {
      const superCount = await prisma.user.count({ where: { role: ROLE_SUPER_ADMIN } });
      if (superCount <= 1) {
        return NextResponse.json(
          { error: "Debe quedar al menos un Super Administrador activo." },
          { status: 400 },
        );
      }
    }

    // Revoke panel privileges safely by demoting to CUSTOMER instead of destroying order history.
    await prisma.user.update({
      where: { id },
      data: { role: ROLE_CUSTOMER },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error revoking panel user access:", error);
    return NextResponse.json({ error: "No se pudo revocar el acceso" }, { status: 500 });
  }
}
