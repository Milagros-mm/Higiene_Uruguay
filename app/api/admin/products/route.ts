import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/backend/db/prisma";
import { requireAdmin } from "@/backend/auth/requireAdmin";
import { toSlug } from "@/backend/services/slugUtils";

export const dynamic = "force-dynamic";

const imageInputSchema = z.object({
  url: z.string().trim().min(1).max(2000),
  publicId: z.string().trim().max(300).nullable().optional(),
  alt: z.string().trim().max(200).nullable().optional(),
});

const createAdminProductSchema = z.object({
  name: z.string().trim().min(2).max(200),
  sku: z.string().trim().min(1).max(40).nullable().optional(),
  barcode: z.string().trim().max(40).nullable().optional(),
  price: z.number().min(0),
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

export async function GET(request: NextRequest) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() || undefined;
    const categoryId = searchParams.get("categoryId") || undefined;
    const onlyInvalidStock = searchParams.get("stockSinDato") === "true";
    const pageRaw = Number(searchParams.get("page") || "1");
    const limitRaw = Number(searchParams.get("limit") || "100");
    const page = Number.isFinite(pageRaw) ? Math.max(1, Math.floor(pageRaw)) : 1;
    const limit = Number.isFinite(limitRaw)
      ? Math.min(500, Math.max(1, Math.floor(limitRaw)))
      : 100;

    const where: Prisma.ProductWhereInput = {};
    if (categoryId) {
      where.categoryId = categoryId === "unassigned" ? null : categoryId;
    }
    if (onlyInvalidStock) {
      where.stockWithoutValidData = true;
    }
    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { erpName: { contains: q, mode: "insensitive" } },
        { sku: { contains: q, mode: "insensitive" } },
        { barcode: { contains: q, mode: "insensitive" } },
      ];
    }

    const [total, products] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          subCategory: { select: { id: true, name: true, slug: true } },
          brand: { select: { id: true, name: true, slug: true } },
          images: { orderBy: { order: "asc" } },
        },
        orderBy: [{ updatedAt: "desc" }, { name: "asc" }],
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return NextResponse.json({
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      products,
    });
  } catch (error) {
    console.error("Error listing admin products:", error);
    return NextResponse.json({ error: "Error al obtener productos" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json().catch(() => null);
    const parsed = createAdminProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos de producto inválidos", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const baseSlug = toSlug(data.name) || "producto";
    const uniqueSuffix = data.sku ? toSlug(data.sku) : Date.now().toString(36);
    const slug = `${baseSlug}-${uniqueSuffix}`;

    if (data.sku) {
      const existingSku = await prisma.product.findUnique({ where: { sku: data.sku } });
      if (existingSku) {
        return NextResponse.json({ error: "Ya existe un producto con ese SKU" }, { status: 409 });
      }
    }

    const images = data.images ?? [];
    const primaryImage = images[0];

    const product = await prisma.product.create({
      data: {
        name: data.name,
        erpName: null,
        isNameEdited: true,
        slug,
        sku: data.sku ?? null,
        barcode: data.barcode ?? null,
        price: data.price,
        compareAtPrice: data.compareAtPrice ?? null,
        unit: data.unit ?? null,
        description: data.description ?? null,
        usageInstructions: data.usageInstructions ?? null,
        warnings: data.warnings ?? null,
        suitableSurfaces: data.suitableSurfaces ?? null,
        categoryId: data.categoryId ?? null,
        subCategoryId: data.subCategoryId ?? null,
        brandId: data.brandId ?? null,
        isBulk: data.isBulk ?? false,
        trackStock: data.trackStock ?? false,
        isActive: data.isActive ?? true,
        erpActive: true,
        isFeatured: data.isFeatured ?? false,
        imageUrl: primaryImage?.url ?? null,
        imagePublicId: primaryImage?.publicId ?? null,
        images:
          images.length > 0
            ? {
                create: images.map((img, index) => ({
                  url: img.url,
                  publicId: img.publicId ?? null,
                  alt: img.alt ?? data.name,
                  order: index,
                })),
              }
            : undefined,
      },
      include: {
        category: true,
        subCategory: true,
        brand: true,
        images: { orderBy: { order: "asc" } },
      },
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    console.error("Error creating admin product:", error);
    return NextResponse.json({ error: "Error al crear producto" }, { status: 500 });
  }
}
