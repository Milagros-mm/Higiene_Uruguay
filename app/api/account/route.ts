import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/backend/auth/auth";
import { prisma } from "@/backend/db/prisma";
import { isAdminRole } from "@/backend/auth/roles";
import { checkRateLimit } from "@/backend/auth/rateLimit";
import {
  deleteCustomerAccount,
  isBlockingOrderStatus,
} from "@/backend/services/accountDeletionService";

export const dynamic = "force-dynamic";

const updateProfileSchema = z.object({
  name: z.string().trim().min(1, "Ingresá tu nombre y apellido").max(120),
  phone: z.string().trim().max(40).optional().default(""),
});

const deleteAccountSchema = z.object({
  password: z.string().max(128).optional(),
  confirmationText: z.string().max(40).optional(),
});

const ACCOUNT_DELETE_RATE_LIMIT = {
  limit: 5,
  windowMs: 15 * 60 * 1000,
};

export async function GET() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  try {
    const [user, userOrders] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          password: true,
          deletedAt: true,
        },
      }),
      prisma.order.findMany({
        where: { userId },
        select: { status: true },
      }),
    ]);

    if (!user || user.deletedAt) {
      return NextResponse.json({ error: "Cuenta no encontrada" }, { status: 404 });
    }

    const activeOrdersCount = userOrders.filter((ord) => isBlockingOrderStatus(ord.status)).length;

    return NextResponse.json({
      id: user.id,
      name: user.name || "",
      email: user.email || "",
      phone: user.phone || "",
      isAdmin: isAdminRole(user.role),
      hasPassword: Boolean(user.password),
      activeOrdersCount,
    });
  } catch (error) {
    console.error("Error loading user account:", error);
    return NextResponse.json(
      { error: "No se pudieron cargar los datos de tu cuenta" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: NextRequest) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  try {
    const rawBody = await request.json().catch(() => null);
    const parsed = updateProfileSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos" },
        { status: 400 },
      );
    }

    const existing = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, deletedAt: true },
    });

    if (!existing || existing.deletedAt) {
      return NextResponse.json({ error: "Cuenta no encontrada" }, { status: 404 });
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        name: parsed.data.name,
        phone: parsed.data.phone || null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
      },
    });

    return NextResponse.json({ ok: true, user: updated });
  } catch (error) {
    console.error("Error updating user account:", error);
    return NextResponse.json({ error: "No se pudieron guardar tus datos" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const rateLimit = await checkRateLimit(`account:delete:${userId}`, ACCOUNT_DELETE_RATE_LIMIT);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Demasiados intentos. Esperá unos minutos y volvé a intentar." },
      { status: 429 },
    );
  }

  try {
    const rawBody = await request.json().catch(() => ({}));
    const parsed = deleteAccountSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
    }

    const result = await deleteCustomerAccount({
      userId,
      password: parsed.data.password,
      confirmationText: parsed.data.confirmationText,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    const response = NextResponse.json({
      ok: true,
      deletedAt: result.deletedAt.toISOString(),
    });

    // Expire both secure and standard Auth.js session cookies immediately on the server.
    for (const cookieName of ["__Secure-authjs.session-token", "authjs.session-token"]) {
      response.cookies.set(cookieName, "", {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 0,
      });
    }

    return response;
  } catch (error) {
    console.error("Error deleting user account:", error);
    return NextResponse.json(
      { error: "No se pudo eliminar tu cuenta en este momento" },
      { status: 500 },
    );
  }
}
