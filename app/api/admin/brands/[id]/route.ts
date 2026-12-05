import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/backend/db/prisma";
import { requireAdmin } from "@/backend/auth/requireAdmin";
import { toSlug } from "@/backend/services/slugUtils";

export const dynamic = "force-dynamic";

const updateBrandSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  slug: z.string().trim().min(2).max(120).optional(),
  logoUrl: z.string().trim().url().nullable().optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const body = await request.json().catch(() => null);
    const parsed = updateBrandSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos inválidos", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const existing = await prisma.brand.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Marca no encontrada" }, { status: 404 });
    }

    const nextSlug = parsed.data.slug ? toSlug(parsed.data.slug) : undefined;
    if (nextSlug && nextSlug !== existing.slug) {
      const conflict = await prisma.brand.findUnique({ where: { slug: nextSlug } });
      if (conflict) {
        return NextResponse.json({ error: "Ya existe otra marca con ese slug" }, { status: 409 });
      }
    }

    const updated = await prisma.brand.update({
      where: { id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(nextSlug !== undefined ? { slug: nextSlug } : {}),
        ...(parsed.data.logoUrl !== undefined ? { logoUrl: parsed.data.logoUrl } : {}),
        ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
      },
    });

    return NextResponse.json({ brand: updated });
  } catch (error) {
    console.error("Error updating admin brand:", error);
    return NextResponse.json({ error: "Error al actualizar marca" }, { status: 500 });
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
    const existing = await prisma.brand.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Marca no encontrada" }, { status: 404 });
    }

    await prisma.brand.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Error deleting admin brand:", error);
    return NextResponse.json({ error: "Error al eliminar marca" }, { status: 500 });
  }
}
