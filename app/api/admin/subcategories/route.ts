import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/backend/db/prisma";
import { requireAdmin } from "@/backend/auth/requireAdmin";
import { toSlug } from "@/backend/services/slugUtils";

export const dynamic = "force-dynamic";

const createSubCategorySchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  order: z.number().int().min(0).max(9999).optional(),
  isActive: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const categoryId = new URL(request.url).searchParams.get("categoryId") || undefined;

    const subCategories = await prisma.subCategory.findMany({
      where: categoryId ? { categoryId } : undefined,
      orderBy: [{ order: "asc" }, { name: "asc" }],
      include: {
        category: { select: { id: true, name: true } },
        _count: { select: { products: true } },
      },
    });

    return NextResponse.json({
      subCategories: subCategories.map((sub) => ({
        id: sub.id,
        categoryId: sub.categoryId,
        categoryName: sub.category.name,
        name: sub.name,
        slug: sub.slug,
        description: sub.description || "",
        order: sub.order,
        isActive: sub.isActive,
        erpCode: sub.erpCode,
        productCount: sub._count.products,
      })),
    });
  } catch (error) {
    console.error("Error listing admin subcategories:", error);
    return NextResponse.json({ error: "Error al obtener subrubros" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json().catch(() => null);
    const parsed = createSubCategorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos de subrubro inválidos", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const parent = await prisma.category.findUnique({ where: { id: parsed.data.categoryId } });
    if (!parent) {
      return NextResponse.json({ error: "Rubro padre no encontrado" }, { status: 404 });
    }

    const slug = toSlug(parsed.data.slug || parsed.data.name);
    if (!slug) {
      return NextResponse.json({ error: "No se pudo generar un slug válido" }, { status: 400 });
    }

    const existing = await prisma.subCategory.findUnique({
      where: { categoryId_slug: { categoryId: parsed.data.categoryId, slug } },
    });
    if (existing) {
      return NextResponse.json(
        { error: "Ya existe un subrubro con ese slug en este rubro" },
        { status: 409 },
      );
    }

    const subCategory = await prisma.subCategory.create({
      data: {
        categoryId: parsed.data.categoryId,
        name: parsed.data.name,
        slug,
        description: parsed.data.description ?? null,
        order: parsed.data.order ?? 0,
        isActive: parsed.data.isActive ?? true,
      },
    });

    return NextResponse.json({ subCategory }, { status: 201 });
  } catch (error) {
    console.error("Error creating admin subcategory:", error);
    return NextResponse.json({ error: "Error al crear subrubro" }, { status: 500 });
  }
}
