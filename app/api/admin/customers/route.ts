import { NextResponse } from "next/server";
import { prisma } from "@/backend/db/prisma";
import { requireAdmin, ROLE_CUSTOMER } from "@/backend/auth/requireAdmin";

export const dynamic = "force-dynamic";

function formatShortDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

export async function GET() {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const [users, orders] = await Promise.all([
      prisma.user.findMany({
        where: { role: ROLE_CUSTOMER, deletedAt: null },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          createdAt: true,
        },
      }),
      prisma.order.findMany({
        where: { customerDeletedAt: null },
        orderBy: { createdAt: "desc" },
        take: 300,
        select: {
          id: true,
          userId: true,
          customerName: true,
          customerPhone: true,
          customerEmail: true,
          deliveryAddress: true,
          createdAt: true,
        },
      }),
    ]);

    const customersByKey = new Map<
      string,
      {
        id: string;
        nombre: string;
        telefono: string;
        email: string;
        direccion?: string;
        tipoCliente: "Particular" | "Empresa";
        tieneCuenta: boolean;
        fechaAlta: string;
      }
    >();

    for (const u of users) {
      const email = (u.email || "").toLowerCase();
      const key = email || u.id;
      customersByKey.set(key, {
        id: u.id,
        nombre: u.name || email || "Cliente",
        telefono: u.phone || "",
        email,
        tipoCliente: "Particular",
        tieneCuenta: true,
        fechaAlta: formatShortDate(u.createdAt),
      });
    }

    for (const ord of orders) {
      const email = (ord.customerEmail || "").toLowerCase();
      const phoneDigits = ord.customerPhone.replace(/\D/g, "");
      const key = email || (phoneDigits ? `phone:${phoneDigits}` : `order:${ord.id}`);
      const existing = customersByKey.get(key);
      if (existing) {
        if (!existing.telefono && ord.customerPhone) existing.telefono = ord.customerPhone;
        if (!existing.direccion && ord.deliveryAddress) existing.direccion = ord.deliveryAddress;
        continue;
      }

      customersByKey.set(key, {
        id: ord.userId || `guest-${phoneDigits || ord.id}`,
        nombre: ord.customerName,
        telefono: ord.customerPhone,
        email,
        direccion: ord.deliveryAddress || undefined,
        tipoCliente: "Particular",
        tieneCuenta: Boolean(ord.userId),
        fechaAlta: formatShortDate(ord.createdAt),
      });
    }

    return NextResponse.json({ customers: Array.from(customersByKey.values()) });
  } catch (error) {
    console.error("Error listing admin customers:", error);
    return NextResponse.json({ error: "Error al obtener clientes" }, { status: 500 });
  }
}
