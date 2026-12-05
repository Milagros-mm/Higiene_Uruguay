import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/backend/db/prisma";
import { requireAdmin } from "@/backend/auth/requireAdmin";
import { toSlug } from "@/backend/services/slugUtils";

export const dynamic = "force-dynamic";

const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  imageUrl: z.string().trim().url().nullable().optional(),
  order: z.number().int().min(0).max(9999).optional(),
  isActive: z.boolean().optional(),
});

export async function GET() {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const categories = await prisma.category.findMany({
      orderBy: [{ order: "asc" }, { name: "asc" }],
      include: {
        _count: { select: { products: true, subCategories: true } },
      },
    });

    return NextResponse.json({
      categories: categories.map((cat) => ({
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        description: cat.description || "",
        imageUrl: cat.imageUrl,
        order: cat.order,
        isActive: cat.isActive,
        erpCode: cat.erpCode,
        productCount: cat._count.products,
        subCategoryCount: cat._count.subCategories,
      })),
    });
  } catch (error) {
    console.error("Error listing admin categories:", error);
    return NextResponse.json({ error: "Error al obtener rubros" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json().catch(() => null);
    const parsed = createCategorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos de rubro inválidos", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const baseSlug = toSlug(parsed.data.slug || parsed.data.name);
    if (!baseSlug) {
      return NextResponse.json({ error: "No se pudo generar un slug válido" }, { status: 400 });
    }

    const existing = await prisma.category.findUnique({ where: { slug: baseSlug } });
    if (existing) {
      return NextResponse.json({ error: "Ya existe un rubro con ese slug" }, { status: 409 });
    }

    const category = await prisma.category.create({
      data: {
        name: parsed.data.name,
        slug: baseSlug,
        description: parsed.data.description ?? null,
        imageUrl: parsed.data.imageUrl ?? null,
        order: parsed.data.order ?? 0,
        isActive: parsed.data.isActive ?? true,
      },
    });

    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    console.error("Error creating admin category:", error);
    return NextResponse.json({ error: "Error al crear rubro" }, { status: 500 });
  }
}
