import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/backend/db/prisma";
import { requireAdmin } from "@/backend/auth/requireAdmin";

export const dynamic = "force-dynamic";

const ALLOWED_ORDER_STATUSES = [
  "PENDIENTE",
  "Pendiente",
  "Confirmado",
  "En preparación",
  "Listo para retirar o enviar",
  "Entregado",
  "Cancelado",
] as const;

const orderItemAdjustmentSchema = z.object({
  productId: z.string().trim().min(1),
  nombre: z.string().trim().min(1),
  presentacion: z.string().trim().optional(),
  cantidad: z.number().int().min(1).max(10000),
  precioUnitario: z.number().min(0),
  descuentoAplicado: z.number().min(0).optional(),
  esSuelto: z.boolean().optional(),
});

const updateAdminOrderSchema = z.object({
  status: z.enum(ALLOWED_ORDER_STATUSES).optional(),
  paymentStatus: z.enum(["Pendiente", "Confirmado"]).optional(),
  internalNote: z.string().trim().max(2000).nullable().optional(),
  items: z.array(orderItemAdjustmentSchema).min(1).max(200).optional(),
});

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const body = await request.json().catch(() => null);
    const parsed = updateAdminOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos de actualización inválidos", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const existing = await prisma.order.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });
    }

    const data = parsed.data;
    const statusForDb = data.status === "Pendiente" ? "PENDIENTE" : data.status;

    let financialPatch:
      | {
          items: z.infer<typeof orderItemAdjustmentSchema>[];
          subtotal: number;
          discountProducts: number;
          total: number;
        }
      | undefined;

    if (data.items) {
      const subtotal = data.items.reduce(
        (acc, item) => acc + item.cantidad * item.precioUnitario,
        0,
      );
      const discountProducts = data.items.reduce(
        (acc, item) => acc + (item.descuentoAplicado || 0),
        0,
      );
      const total = Math.max(0, subtotal - discountProducts - existing.discountCart);
      financialPatch = {
        items: data.items,
        subtotal,
        discountProducts,
        total,
      };
    }

    const updated = await prisma.order.update({
      where: { id },
      data: {
        ...(statusForDb !== undefined ? { status: statusForDb } : {}),
        ...(data.paymentStatus !== undefined ? { paymentStatus: data.paymentStatus } : {}),
        ...(data.internalNote !== undefined ? { internalNote: data.internalNote } : {}),
        ...(financialPatch ?? {}),
      },
    });

    return NextResponse.json({ order: updated });
  } catch (error) {
    console.error("Error updating admin order:", error);
    return NextResponse.json({ error: "Error al actualizar el pedido" }, { status: 500 });
  }
}
