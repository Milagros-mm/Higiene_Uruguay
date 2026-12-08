import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/backend/db/prisma";
import { requireAdmin } from "@/backend/auth/requireAdmin";

export const dynamic = "force-dynamic";

const updateDiscountSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  targetType: z.enum(["PRODUCT", "CATEGORY"]).optional(),
  targetId: z.string().trim().min(1).max(120).optional(),
  type: z.enum(["PERCENTAGE", "FIXED_PRICE"]).optional(),
  value: z.number().min(0).max(10_000_000).optional(),
  startsAt: z.string().trim().nullable().optional(),
  endsAt: z.string().trim().nullable().optional(),
  isActive: z.boolean().optional(),
});

function parseOptionalDate(raw?: string | null, endOfDay = false): Date | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const iso =
    trimmed.length === 10 ? `${trimmed}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}Z` : trimmed;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const body = await request.json().catch(() => null);
    const parsed = updateDiscountSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos inválidos", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const existing = await prisma.discount.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Descuento no encontrado" }, { status: 404 });
    }

    const effectiveType = parsed.data.type ?? existing.type;
    const effectiveValue = parsed.data.value ?? existing.value;
    if (effectiveType === "PERCENTAGE" && effectiveValue > 95) {
      return NextResponse.json(
        { error: "El descuento porcentual no puede superar el 95%" },
        { status: 400 },
      );
    }

    const discount = await prisma.discount.update({
      where: { id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.targetType !== undefined ? { targetType: parsed.data.targetType } : {}),
        ...(parsed.data.targetId !== undefined ? { targetId: parsed.data.targetId } : {}),
        ...(parsed.data.type !== undefined ? { type: parsed.data.type } : {}),
        ...(parsed.data.value !== undefined ? { value: parsed.data.value } : {}),
        ...(parsed.data.startsAt !== undefined
          ? { startsAt: parseOptionalDate(parsed.data.startsAt, false) }
          : {}),
        ...(parsed.data.endsAt !== undefined
          ? { endsAt: parseOptionalDate(parsed.data.endsAt, true) }
          : {}),
        ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
      },
    });

    return NextResponse.json({ discount });
  } catch (error) {
    console.error("Error updating admin discount:", error);
    return NextResponse.json({ error: "Error al actualizar descuento" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const existing = await prisma.discount.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Descuento no encontrado" }, { status: 404 });
    }

    await prisma.discount.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Error deleting admin discount:", error);
    return NextResponse.json({ error: "Error al eliminar descuento" }, { status: 500 });
  }
}
