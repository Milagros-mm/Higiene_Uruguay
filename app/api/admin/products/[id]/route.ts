import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/backend/db/prisma";
import { requireAdmin } from "@/backend/auth/requireAdmin";
import { deleteCloudinaryAsset } from "@/backend/services/cloudinaryService";

export const dynamic = "force-dynamic";

const imageInputSchema = z.object({
  url: z.string().trim().min(1).max(2000),
  publicId: z.string().trim().max(300).nullable().optional(),
  alt: z.string().trim().max(200).nullable().optional(),
});

// Note: `stock` and `erpName` are intentionally excluded because Apolo is the single source of truth for them.
const updateAdminProductSchema = z.object({
  name: z.string().trim().min(2).max(200).optional(),
  resetNameToErp: z.boolean().optional(),
  barcode: z.string().trim().max(40).nullable().optional(),
  compareAtPrice: z.number().min(0).nullable().optional(),
  unit: z.string().trim().max(60).nullable().optional(),
  description: z.string().trim().max(5000).nullable().optional(),
  usageInstructions: z.string().trim().max(3000).nullable().optional(),
  warnings: z.string().trim().max(3000).nullable().optional(),
  suitableSurfaces: z.string().trim().max(3000).nullable().optional(),
  categoryId: z.string().trim().min(1).nullable().optional(),
  subCategoryId: z.string().trim().min(1).nullable().optional(),
  brandId: z.string().trim().min(1).nullable().optional(),
  isBulk: z.boolean().optional(),
  trackStock: z.boolean().optional(),
  isActive: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  images: z.array(imageInputSchema).max(10).optional(),
});

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        subCategory: true,
        brand: true,
        images: { orderBy: { order: "asc" } },
      },
    });

    if (!product) {
      return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 });
    }

    return NextResponse.json({ product });
  } catch (error) {
    console.error("Error fetching admin product:", error);
    return NextResponse.json({ error: "Error al obtener producto" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await params;
    const body = await request.json().catch(() => null);
    const parsed = updateAdminProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos inválidos", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const existing = await prisma.product.findUnique({
      where: { id },
      include: { images: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 });
    }

    const data = parsed.data;
    const nameChanged = data.name !== undefined && data.name !== existing.name;

    let removedPublicIds: string[] = [];
    if (data.images !== undefined) {
      const nextPublicIds = new Set(
        data.images.map((img) => img.publicId).filter((pid): pid is string => Boolean(pid)),
      );
      const previousPublicIds = new Set<string>();
      if (existing.imagePublicId) previousPublicIds.add(existing.imagePublicId);
      for (const img of existing.images) {
        if (img.publicId) previousPublicIds.add(img.publicId);
      }
      removedPublicIds = Array.from(previousPublicIds).filter((pid) => !nextPublicIds.has(pid));
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (data.images !== undefined) {
        await tx.productImage.deleteMany({ where: { productId: id } });
      }

      const nextPrimaryImage = data.images?.[0];

      return tx.product.update({
        where: { id },
        data: {
          ...(data.name !== undefined ? { name: data.name } : {}),
          ...(data.resetNameToErp
            ? { isNameEdited: false }
            : nameChanged
              ? { isNameEdited: true }
              : {}),
          ...(data.barcode !== undefined ? { barcode: data.barcode } : {}),
          ...(data.compareAtPrice !== undefined ? { compareAtPrice: data.compareAtPrice } : {}),
          ...(data.unit !== undefined ? { unit: data.unit } : {}),
          ...(data.description !== undefined ? { description: data.description } : {}),
          ...(data.usageInstructions !== undefined
            ? { usageInstructions: data.usageInstructions }
            : {}),
          ...(data.warnings !== undefined ? { warnings: data.warnings } : {}),
          ...(data.suitableSurfaces !== undefined
            ? { suitableSurfaces: data.suitableSurfaces }
            : {}),
          ...(data.categoryId !== undefined ? { categoryId: data.categoryId } : {}),
          ...(data.subCategoryId !== undefined ? { subCategoryId: data.subCategoryId } : {}),
          ...(data.brandId !== undefined ? { brandId: data.brandId } : {}),
          ...(data.isBulk !== undefined ? { isBulk: data.isBulk } : {}),
          ...(data.trackStock !== undefined ? { trackStock: data.trackStock } : {}),
          ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
          ...(data.isFeatured !== undefined ? { isFeatured: data.isFeatured } : {}),
          ...(data.images !== undefined
            ? {
                imageUrl: nextPrimaryImage?.url ?? null,
                imagePublicId: nextPrimaryImage?.publicId ?? null,
                images:
                  data.images.length > 0
                    ? {
                        create: data.images.map((img, index) => ({
                          url: img.url,
                          publicId: img.publicId ?? null,
                          alt: img.alt ?? data.name ?? existing.name,
                          order: index,
                        })),
                      }
                    : undefined,
              }
            : {}),
        },
        include: {
          category: true,
          subCategory: true,
          brand: true,
          images: { orderBy: { order: "asc" } },
        },
      });
    });

    // Clean up removed Cloudinary assets asynchronously without failing the DB response.
    if (removedPublicIds.length > 0 && process.env.CLOUDINARY_API_SECRET) {
      await Promise.allSettled(removedPublicIds.map((pid) => deleteCloudinaryAsset(pid)));
    }

    return NextResponse.json({ product: updated });
  } catch (error) {
    console.error("Error updating admin product:", error);
    return NextResponse.json({ error: "Error al actualizar producto" }, { status: 500 });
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
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 });
    }

    // Always use logical deactivation so order history and Apolo SKU links remain intact.
    const product = await prisma.product.update({
      where: { id },
      data: { isActive: false },
    });

    return NextResponse.json({ product, deactivated: true });
  } catch (error) {
    console.error("Error deactivating admin product:", error);
    return NextResponse.json({ error: "Error al desactivar producto" }, { status: 500 });
  }
}
