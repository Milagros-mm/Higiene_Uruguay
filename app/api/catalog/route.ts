import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/backend/db/prisma";
import {
  computeVisualStock,
  getPendingReservedStockMap,
} from "@/backend/services/stockAvailability";

export const dynamic = "force-dynamic";

const PUBLIC_CACHE_HEADERS = {
  "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
};

/**
 * Public catalog snapshot for anonymous storefront visitors.
 * Strictly returns active public items and computes visual stock availability
 * against pending orders without exposing internal admin fields.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const metaOnly =
      searchParams.get("metaOnly") === "1" || searchParams.get("metaOnly") === "true";
    const now = new Date();
    const visibleProductFilter = { erpActive: true, isActive: true, price: { gt: 0 } };

    const [categories, subCategories, brands, products, discounts, reservedMap] = await Promise.all(
      [
        prisma.category.findMany({
          where: { isActive: true },
          orderBy: [{ order: "asc" }, { name: "asc" }],
          select: {
            id: true,
            name: true,
            slug: true,
            description: true,
            order: true,
            isActive: true,
            _count: { select: { products: { where: visibleProductFilter } } },
          },
        }),
        prisma.subCategory.findMany({
          where: { isActive: true },
          orderBy: [{ order: "asc" }, { name: "asc" }],
          select: {
            id: true,
            categoryId: true,
            name: true,
            slug: true,
            description: true,
            order: true,
            isActive: true,
            _count: { select: { products: { where: visibleProductFilter } } },
          },
        }),
        prisma.brand.findMany({
          where: { isActive: true },
          orderBy: { name: "asc" },
          select: {
            id: true,
            name: true,
            slug: true,
            logoUrl: true,
            isActive: true,
            _count: { select: { products: { where: visibleProductFilter } } },
          },
        }),
        metaOnly
          ? Promise.resolve([])
          : prisma.product.findMany({
              where: visibleProductFilter,
              orderBy: [{ isFeatured: "desc" }, { name: "asc" }],
              select: {
                id: true,
                sku: true,
                barcode: true,
                name: true,
                slug: true,
                description: true,
                usageInstructions: true,
                warnings: true,
                suitableSurfaces: true,
                unit: true,
                price: true,
                stock: true,
                trackStock: true,
                stockWithoutValidData: true,
                isBulk: true,
                isActive: true,
                isFeatured: true,
                categoryId: true,
                subCategoryId: true,
                brandId: true,
                imageUrl: true,
                images: {
                  orderBy: { order: "asc" },
                  select: { url: true },
                },
              },
            }),
        prisma.discount.findMany({
          where: {
            isActive: true,
            AND: [
              { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
              { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
            ],
          },
          select: {
            id: true,
            name: true,
            targetType: true,
            targetId: true,
            type: true,
            value: true,
            startsAt: true,
            endsAt: true,
            isActive: true,
          },
        }),
        metaOnly ? Promise.resolve(new Map<string, number>()) : getPendingReservedStockMap(),
      ],
    );

    const publicProducts = products.map((product) => {
      const { availableStock } = computeVisualStock(
        product.stock,
        product.trackStock,
        reservedMap.get(product.id) || 0,
      );
      return {
        ...product,
        stock: availableStock,
      };
    });

    return NextResponse.json(
      {
        categories: categories.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          description: c.description || "",
          order: c.order,
          isActive: c.isActive,
          productCount: c._count.products,
        })),
        subCategories: subCategories.map((s) => ({
          id: s.id,
          categoryId: s.categoryId,
          name: s.name,
          slug: s.slug,
          description: s.description || "",
          order: s.order,
          isActive: s.isActive,
          productCount: s._count.products,
        })),
        brands: brands.map((b) => ({
          id: b.id,
          name: b.name,
          slug: b.slug,
          logoUrl: b.logoUrl,
          isActive: b.isActive,
          productCount: b._count.products,
        })),
        products: publicProducts,
        discounts,
      },
      { headers: PUBLIC_CACHE_HEADERS },
    );
  } catch (error) {
    console.error("Error in GET /api/catalog:", error);
    return NextResponse.json({ error: "Error al cargar el catálogo público" }, { status: 500 });
  }
}
