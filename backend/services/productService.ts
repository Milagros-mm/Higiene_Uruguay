import { Prisma } from "@prisma/client";
import { prisma } from "@/backend/db/prisma";
import { Category, Product } from "@/types";
import { computeVisualStock, getPendingReservedStockMap } from "./stockAvailability";

export interface ProductFilterOptions {
  query?: string;
  category?: string;
  brand?: string | string[];
  isBulk?: boolean;
  onSale?: boolean;
  inStockOnly?: boolean;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: "relevance" | "price_asc" | "price_desc" | "name_asc" | "name_desc";
  limit?: number;
  offset?: number;
}

export interface BrandFilterItem {
  name: string;
  count: number;
}

export interface CategoryFilterItem {
  id: string;
  slug: string;
  name: string;
  count: number;
}

export interface ProductsResponse {
  products: Product[];
  total: number;
  categories: CategoryFilterItem[];
  brands: BrandFilterItem[];
  priceBounds: {
    min: number;
    max: number;
  };
}

const DEFAULT_PLACEHOLDER_IMAGE = "/images/products/placeholder.svg";

const PRODUCT_INCLUDE = {
  category: true,
  brand: true,
  images: { orderBy: { order: "asc" as const } },
} satisfies Prisma.ProductInclude;

type ProductWithRelations = Prisma.ProductGetPayload<{ include: typeof PRODUCT_INCLUDE }>;

function mapRecordToProduct(record: ProductWithRelations, reservedQty: number): Product {
  const { availableStock, inStock } = computeVisualStock(
    record.stock,
    record.trackStock,
    reservedQty,
  );

  const images: string[] = [];
  if (record.imageUrl) images.push(record.imageUrl);
  for (const img of record.images) {
    if (img.url && !images.includes(img.url)) images.push(img.url);
  }
  if (images.length === 0) images.push(DEFAULT_PLACEHOLDER_IMAGE);

  const compareAtPrice =
    record.compareAtPrice && record.compareAtPrice > record.price
      ? record.compareAtPrice
      : undefined;

  const badges: string[] = [];
  if (compareAtPrice) badges.push("OFERTA");
  if (record.isBulk) badges.push("SUELTO");
  if (!inStock) badges.push("SIN STOCK");

  return {
    id: record.id,
    slug: record.slug,
    name: record.name,
    description: record.description || "",
    price: record.price,
    originalPrice: compareAtPrice,
    compareAtPrice,
    categoryId: record.categoryId || "general",
    categoryName: record.category?.name || "General",
    categorySlug: record.category?.slug || "general",
    images,
    inStock,
    badges,
    sku: record.sku || undefined,
    barcode: record.barcode || undefined,
    brand: record.brand?.name || undefined,
    isBulk: record.isBulk,
    bulkPresentation: record.unit || undefined,
    stock: availableStock,
    isOnSale: Boolean(compareAtPrice),
    dilutionInstructions: record.usageInstructions || undefined,
    suitableSurfaces: record.suitableSurfaces || undefined,
    precautions: record.warnings || undefined,
  };
}

export async function getProducts(options: ProductFilterOptions = {}): Promise<ProductsResponse> {
  const {
    query,
    category,
    brand,
    isBulk,
    onSale,
    inStockOnly,
    minPrice,
    maxPrice,
    sortBy = "relevance",
    limit,
    offset = 0,
  } = options;

  const where: Prisma.ProductWhereInput = {
    erpActive: true,
    isActive: true,
  };

  if (category && category.trim() !== "" && category.toLowerCase() !== "todas") {
    const cleanCat = category.trim();
    where.category = {
      is: {
        OR: [{ id: cleanCat }, { slug: cleanCat }],
      },
    };
  }

  if (query && query.trim() !== "") {
    const term = query.trim();
    where.OR = [
      { name: { contains: term, mode: "insensitive" } },
      { description: { contains: term, mode: "insensitive" } },
      { sku: { contains: term, mode: "insensitive" } },
      { brand: { is: { name: { contains: term, mode: "insensitive" } } } },
      { category: { is: { name: { contains: term, mode: "insensitive" } } } },
    ];
  }

  if (brand) {
    const selectedBrands = (Array.isArray(brand) ? brand : [brand]).filter(
      (b) => b && b !== "todas",
    );
    if (selectedBrands.length > 0) {
      where.brand = { is: { name: { in: selectedBrands } } };
    }
  }

  if (typeof isBulk === "boolean") {
    where.isBulk = isBulk;
  }

  if (onSale) {
    where.compareAtPrice = { not: null };
  }

  if (typeof minPrice === "number" && Number.isFinite(minPrice)) {
    where.price = { ...(where.price as Prisma.FloatFilter | undefined), gte: minPrice };
  }
  if (typeof maxPrice === "number" && Number.isFinite(maxPrice)) {
    where.price = { ...(where.price as Prisma.FloatFilter | undefined), lte: maxPrice };
  }

  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    sortBy === "price_asc"
      ? [{ price: "asc" }]
      : sortBy === "price_desc"
        ? [{ price: "desc" }]
        : sortBy === "name_asc"
          ? [{ name: "asc" }]
          : sortBy === "name_desc"
            ? [{ name: "desc" }]
            : [{ isFeatured: "desc" }, { name: "asc" }];

  const [records, categories, brands, priceBounds, reservedMap] = await Promise.all([
    prisma.product.findMany({ where, include: PRODUCT_INCLUDE, orderBy }),
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: [{ order: "asc" }, { name: "asc" }],
      include: {
        _count: { select: { products: { where: { erpActive: true, isActive: true } } } },
      },
    }),
    prisma.brand.findMany({
      where: { isActive: true },
      include: {
        _count: { select: { products: { where: { erpActive: true, isActive: true } } } },
      },
    }),
    prisma.product.aggregate({
      where: { erpActive: true, isActive: true },
      _min: { price: true },
      _max: { price: true },
    }),
    getPendingReservedStockMap(),
  ]);

  let mapped = records.map((record) => mapRecordToProduct(record, reservedMap.get(record.id) || 0));
  if (inStockOnly) {
    mapped = mapped.filter((p) => p.inStock);
  }

  const total = mapped.length;
  const paginated = typeof limit === "number" ? mapped.slice(offset, offset + limit) : mapped;

  return {
    products: paginated,
    total,
    categories: categories.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      count: c._count.products,
    })),
    brands: brands
      .filter((b) => b._count.products > 0)
      .map((b) => ({ name: b.name, count: b._count.products }))
      .sort((a, b) => b.count - a.count),
    priceBounds: {
      min: priceBounds._min.price ?? 0,
      max: priceBounds._max.price ?? 0,
    },
  };
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const cleanSlug = decodeURIComponent(slug).trim();
  const [record, reservedMap] = await Promise.all([
    prisma.product.findFirst({
      where: {
        erpActive: true,
        isActive: true,
        OR: [{ slug: cleanSlug }, { id: cleanSlug }, { sku: cleanSlug }],
      },
      include: PRODUCT_INCLUDE,
    }),
    getPendingReservedStockMap(),
  ]);

  if (!record) return null;
  return mapRecordToProduct(record, reservedMap.get(record.id) || 0);
}

export async function getRelatedProducts(currentProductId: string, limit = 4): Promise<Product[]> {
  const current = await prisma.product.findUnique({
    where: { id: currentProductId },
    select: { categoryId: true, brandId: true },
  });

  const reservedMap = await getPendingReservedStockMap();
  const orFilters: Prisma.ProductWhereInput[] = [];
  if (current?.categoryId) orFilters.push({ categoryId: current.categoryId });
  if (current?.brandId) orFilters.push({ brandId: current.brandId });

  const related = await prisma.product.findMany({
    where: {
      erpActive: true,
      isActive: true,
      id: { not: currentProductId },
      ...(orFilters.length > 0 ? { OR: orFilters } : {}),
    },
    include: PRODUCT_INCLUDE,
    take: limit,
  });

  return related.map((record) => mapRecordToProduct(record, reservedMap.get(record.id) || 0));
}

export async function getAllCategories(): Promise<Category[]> {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: [{ order: "asc" }, { name: "asc" }],
    include: {
      _count: {
        select: {
          products: { where: { erpActive: true, isActive: true } },
        },
      },
    },
  });

  return categories.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    icon: c.imageUrl || "Package",
    itemCount: c._count.products,
    featured: c.order <= 4,
  }));
}
