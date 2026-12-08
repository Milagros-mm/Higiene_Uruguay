import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/backend/db/prisma";
import { requireAdmin } from "@/backend/auth/requireAdmin";

export const dynamic = "force-dynamic";

const discountSchema = z.object({
  name: z.string().trim().min(2).max(120),
  targetType: z.enum(["PRODUCT", "CATEGORY"]),
  targetId: z.string().trim().min(1).max(120),
  type: z.enum(["PERCENTAGE", "FIXED_PRICE"]),
  value: z.number().min(0).max(10_000_000),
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

export async function GET() {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const discounts = await prisma.discount.findMany({
      orderBy: [{ createdAt: "desc" }],
    });

    return NextResponse.json({ discounts });
  } catch (error) {
    console.error("Error listing admin discounts:", error);
    return NextResponse.json({ error: "Error al obtener descuentos" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json().catch(() => null);
    const parsed = discountSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos de descuento inválidos", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    if (parsed.data.type === "PERCENTAGE" && parsed.data.value > 95) {
      return NextResponse.json(
        { error: "El descuento porcentual no puede superar el 95%" },
        { status: 400 },
      );
    }

    const discount = await prisma.discount.create({
      data: {
        name: parsed.data.name,
        targetType: parsed.data.targetType,
        targetId: parsed.data.targetId,
        type: parsed.data.type,
        value: parsed.data.value,
        startsAt: parseOptionalDate(parsed.data.startsAt, false),
        endsAt: parseOptionalDate(parsed.data.endsAt, true),
        isActive: parsed.data.isActive ?? true,
      },
    });

    return NextResponse.json({ discount }, { status: 201 });
  } catch (error) {
    console.error("Error creating admin discount:", error);
    return NextResponse.json({ error: "Error al crear descuento" }, { status: 500 });
  }
}
