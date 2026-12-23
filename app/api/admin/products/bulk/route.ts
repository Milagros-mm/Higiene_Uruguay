import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/backend/db/prisma";
import { requireAdmin } from "@/backend/auth/requireAdmin";
import { buildBulkProductUpdatePayload } from "@/backend/services/productBulkUtils";

export const dynamic = "force-dynamic";

const MAX_BULK_PRODUCT_IDS = 2000;

const bulkProductAssignmentSchema = z
  .object({
    productIds: z
      .array(z.string().trim().min(1))
      .min(1, "Seleccioná al menos un producto")
      .max(MAX_BULK_PRODUCT_IDS, `Máximo ${MAX_BULK_PRODUCT_IDS} productos por operación`),
    categoryId: z.string().trim().min(1).nullable().optional(),
    subCategoryId: z.string().trim().min(1).nullable().optional(),
    brandId: z.string().trim().min(1).nullable().optional(),
    isBulk: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.categoryId !== undefined ||
      data.subCategoryId !== undefined ||
      data.brandId !== undefined ||
      data.isBulk !== undefined,
    {
      message: "Elegí al menos un rubro, subrubro, marca o suelto para aplicar",
    },
  );

export async function PATCH(request: NextRequest) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const rawBody = await request.json().catch(() => null);
    const parsed = bulkProductAssignmentSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Datos inválidos para asignación masiva" },
        { status: 400 },
      );
    }

    const { productIds, categoryId, subCategoryId, brandId, isBulk } = parsed.data;
    const uniqueProductIds = Array.from(new Set(productIds));

    if (typeof categoryId === "string") {
      const category = await prisma.category.findUnique({
        where: { id: categoryId },
        select: { id: true },
      });
      if (!category) {
        return NextResponse.json({ error: "El rubro seleccionado no existe" }, { status: 404 });
      }
    }

    let resolvedCategoryId = categoryId;
    if (typeof subCategoryId === "string") {
      const subCategory = await prisma.subCategory.findUnique({
        where: { id: subCategoryId },
        select: { id: true, categoryId: true },
      });
      if (!subCategory) {
        return NextResponse.json({ error: "El subrubro seleccionado no existe" }, { status: 404 });
      }
      if (typeof categoryId === "string" && subCategory.categoryId !== categoryId) {
        return NextResponse.json(
          { error: "El subrubro no pertenece al rubro seleccionado" },
          { status: 400 },
        );
      }
      if (categoryId === null) {
        return NextResponse.json(
          { error: "No podés asignar un subrubro si quitás el rubro" },
          { status: 400 },
        );
      }
      if (resolvedCategoryId === undefined) {
        resolvedCategoryId = subCategory.categoryId;
      }
    }

    if (typeof brandId === "string") {
      const brand = await prisma.brand.findUnique({
        where: { id: brandId },
        select: { id: true },
      });
      if (!brand) {
        return NextResponse.json({ error: "La marca seleccionada no existe" }, { status: 404 });
      }
    }

    const updateData = buildBulkProductUpdatePayload({
      categoryId: resolvedCategoryId,
      subCategoryId,
      brandId,
      isBulk,
    });

    const result = await prisma.product.updateMany({
      where: { id: { in: uniqueProductIds } },
      data: updateData,
    });

    return NextResponse.json({
      updatedCount: result.count,
      applied: updateData,
    });
  } catch (error) {
    console.error("Error in PATCH /api/admin/products/bulk:", error);
    return NextResponse.json(
      { error: "No se pudieron actualizar los productos seleccionados" },
      { status: 500 },
    );
  }
}
