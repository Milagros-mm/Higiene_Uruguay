import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/backend/db/prisma";
import { requireAdmin } from "@/backend/auth/requireAdmin";
import { toSlug } from "@/backend/services/slugUtils";

export const dynamic = "force-dynamic";

const createBrandSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(120).optional(),
  logoUrl: z.string().trim().url().nullable().optional(),
  isActive: z.boolean().optional(),
});

export async function GET() {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const brands = await prisma.brand.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: { select: { products: true } },
      },
    });

    return NextResponse.json({
      brands: brands.map((b) => ({
        id: b.id,
        name: b.name,
        slug: b.slug,
        logoUrl: b.logoUrl,
        isActive: b.isActive,
        erpCode: b.erpCode,
        productCount: b._count.products,
      })),
    });
  } catch (error) {
    console.error("Error listing admin brands:", error);
    return NextResponse.json({ error: "Error al obtener marcas" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json().catch(() => null);
    const parsed = createBrandSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos de marca inválidos", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const slug = toSlug(parsed.data.slug || parsed.data.name);
    if (!slug) {
      return NextResponse.json({ error: "No se pudo generar un slug válido" }, { status: 400 });
    }

    const existing = await prisma.brand.findUnique({ where: { slug } });
    if (existing) {
      return NextResponse.json({ error: "Ya existe una marca con ese slug" }, { status: 409 });
    }

    const brand = await prisma.brand.create({
      data: {
        name: parsed.data.name,
        slug,
        logoUrl: parsed.data.logoUrl ?? null,
        isActive: parsed.data.isActive ?? true,
      },
    });

    return NextResponse.json({ brand }, { status: 201 });
  } catch (error) {
    console.error("Error creating admin brand:", error);
    return NextResponse.json({ error: "Error al crear marca" }, { status: 500 });
  }
}
