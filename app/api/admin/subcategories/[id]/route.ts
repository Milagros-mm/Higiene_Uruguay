import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/backend/db/prisma";
import { requireAdmin } from "@/backend/auth/requireAdmin";
import { toSlug } from "@/backend/services/slugUtils";

export const dynamic = "force-dynamic";

const updateSubCategorySchema = z.object({
  categoryId: z.string().min(1).optional(),
  name: z.string().trim().min(2).max(120).optional(),
  slug: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  order: z.number().int().min(0).max(9999).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const body = await request.json().catch(() => null);
    const parsed = updateSubCategorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos inválidos", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const existing = await prisma.subCategory.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Subrubro no encontrado" }, { status: 404 });
    }

    const nextCategoryId = parsed.data.categoryId ?? existing.categoryId;
    const nextSlug = parsed.data.slug ? toSlug(parsed.data.slug) : existing.slug;

    if (nextCategoryId !== existing.categoryId || nextSlug !== existing.slug) {
      const conflict = await prisma.subCategory.findUnique({
        where: { categoryId_slug: { categoryId: nextCategoryId, slug: nextSlug } },
      });
      if (conflict && conflict.id !== id) {
        return NextResponse.json(
          { error: "Ya existe un subrubro con ese slug en el rubro seleccionado" },
          { status: 409 },
        );
      }
    }

    const updated = await prisma.subCategory.update({
      where: { id },
      data: {
        ...(parsed.data.categoryId !== undefined ? { categoryId: parsed.data.categoryId } : {}),
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.slug !== undefined ? { slug: nextSlug } : {}),
        ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
        ...(parsed.data.order !== undefined ? { order: parsed.data.order } : {}),
        ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
      },
    });

    return NextResponse.json({ subCategory: updated });
  } catch (error) {
    console.error("Error updating admin subcategory:", error);
    return NextResponse.json({ error: "Error al actualizar subrubro" }, { status: 500 });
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
    const existing = await prisma.subCategory.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Subrubro no encontrado" }, { status: 404 });
    }

    await prisma.subCategory.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Error deleting admin subcategory:", error);
    return NextResponse.json({ error: "Error al eliminar subrubro" }, { status: 500 });
  }
}
