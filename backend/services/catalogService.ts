import { Prisma } from "@prisma/client";
import { prisma } from "@/backend/db/prisma";
import {
  BackendCatalogFilters,
  BackendCatalogResponse,
  BackendProduct,
  BackendRubro,
} from "@/backend/types/catalog";
import { computeVisualStock, getPendingReservedStockMap } from "./stockAvailability";

const DEFAULT_TRANSFER_DISCOUNT_RATIO = 0.9;
const DEFAULT_PRODUCT_IMAGE = "/images/products/placeholder.svg";
const MAX_PAGE_LIMIT = 100;

const PRODUCT_PUBLIC_INCLUDE = {
  category: true,
  subCategory: true,
  brand: true,
  images: {
    orderBy: { order: "asc" as const },
  },
} satisfies Prisma.ProductInclude;

type PublicProductRecord = Prisma.ProductGetPayload<{
  include: typeof PRODUCT_PUBLIC_INCLUDE;
}>;

interface ActiveDiscountRecord {
  targetType: string;
  targetId: string;
  type: string;
  value: number;
}

async function getActiveDiscounts(): Promise<ActiveDiscountRecord[]> {
  const now = new Date();
  return prisma.discount.findMany({
    where: {
      isActive: true,
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
      ],
    },
    select: {
      targetType: true,
      targetId: true,
      type: true,
      value: true,
    },
  });
}

function applyBestDiscount(
  basePrice: number,
  productId: string,
  categoryId: string | null,
  discounts: ActiveDiscountRecord[],
): { finalPrice: number; compareAtPrice?: number; discountPercentage?: number } {
  let bestPrice = basePrice;

  for (const discount of discounts) {
    const matchesProduct = discount.targetType === "PRODUCT" && discount.targetId === productId;
    const matchesCategory =
      discount.targetType === "CATEGORY" && categoryId !== null && discount.targetId === categoryId;

    if (!matchesProduct && !matchesCategory) continue;

    let candidatePrice = basePrice;
    if (discount.type === "PERCENTAGE") {
      const pct = Math.min(Math.max(discount.value, 0), 95);
      candidatePrice = Math.round(basePrice * (1 - pct / 100));
    } else if (discount.type === "FIXED_PRICE") {
      candidatePrice = Math.max(0, Math.round(discount.value));
    }

    if (candidatePrice < bestPrice) {
      bestPrice = candidatePrice;
    }
  }

  if (bestPrice < basePrice && basePrice > 0) {
    return {
      finalPrice: bestPrice,
      compareAtPrice: basePrice,
      discountPercentage: Math.round(((basePrice - bestPrice) / basePrice) * 100),
    };
  }

  return { finalPrice: basePrice };
}

function mapProductToBackendProduct(
  record: PublicProductRecord,
  reservedQty: number,
  discounts: ActiveDiscountRecord[],
): BackendProduct {
  const { availableStock, inStock } = computeVisualStock(
    record.stock,
    record.trackStock,
    reservedQty,
  );

  const discountResult = applyBestDiscount(record.price, record.id, record.categoryId, discounts);
  const precio = discountResult.finalPrice;
  const precioAnterior =
    discountResult.compareAtPrice ??
    (record.compareAtPrice && record.compareAtPrice > precio ? record.compareAtPrice : undefined);

  const descuentoPorcentaje =
    discountResult.discountPercentage ??
    (precioAnterior && precioAnterior > precio
      ? Math.round(((precioAnterior - precio) / precioAnterior) * 100)
      : undefined);

  const gallery = record.images.map((img) => img.url).filter(Boolean);
  const imagenes: string[] = [];
  if (record.imageUrl) {
    imagenes.push(record.imageUrl);
  }
  for (const url of gallery) {
    if (!imagenes.includes(url)) {
      imagenes.push(url);
    }
  }
  if (imagenes.length === 0) {
    imagenes.push(DEFAULT_PRODUCT_IMAGE);
  }

  const insignia: BackendProduct["insignia"] = !inStock
    ? "sin_stock"
    : descuentoPorcentaje && descuentoPorcentaje > 0
      ? "oferta"
      : undefined;

  return {
    id: record.id,
    sku: record.sku || record.id,
    codigoBarras: record.barcode || undefined,
    slug: record.slug,
    nombre: record.name,
    marca: record.brand?.name || undefined,
    contenido: record.unit || undefined,
    descripcion: record.description || "",
    modoDeUso: record.usageInstructions || undefined,
    advertencias: record.warnings || undefined,
    superficiesAptas: record.suitableSurfaces || undefined,
    rubroId: record.category?.id || "sin-rubro",
    rubroNombre: record.category?.name || "General",
    rubroSlug: record.category?.slug || "general",
    subrubroId: record.subCategory?.id || undefined,
    subrubroNombre: record.subCategory?.name || undefined,
    subrubroSlug: record.subCategory?.slug || undefined,
    precio,
    precioAnterior,
    descuentoPorcentaje,
    precioTransferencia: Math.round(precio * DEFAULT_TRANSFER_DISCOUNT_RATIO),
    enStock: inStock,
    stockCantidad: availableStock,
    imagenes,
    imagenEsIlustrativa: imagenes.length === 1 && imagenes[0] === DEFAULT_PRODUCT_IMAGE,
    insignia,
    fechaCreacion: record.createdAt.toISOString(),
  };
}

function buildPublicWhere(filters: BackendCatalogFilters): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = {
    erpActive: true,
    isActive: true,
  };

  if (filters.rubroSlug && filters.rubroSlug !== "todos") {
    where.category = {
      is: {
        OR: [{ slug: filters.rubroSlug }, { id: filters.rubroSlug }],
      },
    };
  }

  if (filters.subrubroSlug && filters.subrubroSlug !== "todos") {
    where.subCategory = {
      is: {
        OR: [{ slug: filters.subrubroSlug }, { id: filters.subrubroSlug }],
      },
    };
  }

  if (filters.q && filters.q.trim() !== "") {
    const term = filters.q.trim();
    where.OR = [
      { name: { contains: term, mode: "insensitive" } },
      { erpName: { contains: term, mode: "insensitive" } },
      { description: { contains: term, mode: "insensitive" } },
      { sku: { contains: term, mode: "insensitive" } },
      { brand: { is: { name: { contains: term, mode: "insensitive" } } } },
      { category: { is: { name: { contains: term, mode: "insensitive" } } } },
      { subCategory: { is: { name: { contains: term, mode: "insensitive" } } } },
    ];
  }

  if (filters.marcas && filters.marcas.length > 0) {
    where.brand = {
      is: {
        OR: [{ name: { in: filters.marcas } }, { slug: { in: filters.marcas } }],
      },
    };
  }

  if (typeof filters.precioMin === "number" && Number.isFinite(filters.precioMin)) {
    where.price = { ...(where.price as Prisma.FloatFilter | undefined), gte: filters.precioMin };
  }
  if (typeof filters.precioMax === "number" && Number.isFinite(filters.precioMax)) {
    where.price = { ...(where.price as Prisma.FloatFilter | undefined), lte: filters.precioMax };
  }

  return where;
}

function resolveOrderBy(
  orden: BackendCatalogFilters["orden"],
): Prisma.ProductOrderByWithRelationInput[] {
  switch (orden) {
    case "precio_asc":
      return [{ price: "asc" }, { name: "asc" }];
    case "precio_desc":
      return [{ price: "desc" }, { name: "asc" }];
    case "nombre_asc":
      return [{ name: "asc" }];
    case "nombre_desc":
      return [{ name: "desc" }];
    case "mas_nuevo":
      return [{ createdAt: "desc" }];
    case "mas_viejo":
      return [{ createdAt: "asc" }];
    case "destacado":
    default:
      return [{ isFeatured: "desc" }, { name: "asc" }];
  }
}

export async function getBackendCatalog(
  filters: BackendCatalogFilters = {},
): Promise<BackendCatalogResponse> {
  const pagina = Math.max(1, Math.floor(filters.pagina || 1));
  const limite = Math.min(MAX_PAGE_LIMIT, Math.max(1, Math.floor(filters.limite || 12)));
  const skip = (pagina - 1) * limite;

  const baseContextWhere = buildPublicWhere({
    rubroSlug: filters.rubroSlug,
    subrubroSlug: filters.subrubroSlug,
    q: filters.q,
  });
  const fullWhere = buildPublicWhere(filters);

  const [total, products, priceBounds, brandRows, categories, reservedMap, activeDiscounts] =
    await Promise.all([
      prisma.product.count({ where: fullWhere }),
      prisma.product.findMany({
        where: fullWhere,
        include: PRODUCT_PUBLIC_INCLUDE,
        orderBy: resolveOrderBy(filters.orden),
        skip,
        take: limite,
      }),
      prisma.product.aggregate({
        where: baseContextWhere,
        _min: { price: true },
        _max: { price: true },
      }),
      prisma.brand.findMany({
        where: {
          isActive: true,
          products: { some: baseContextWhere },
        },
        select: { name: true },
        orderBy: { name: "asc" },
      }),
      prisma.category.findMany({
        where: { isActive: true },
        orderBy: [{ order: "asc" }, { name: "asc" }],
        include: {
          _count: {
            select: {
              products: { where: { erpActive: true, isActive: true } },
            },
          },
          subCategories: {
            where: { isActive: true },
            orderBy: [{ order: "asc" }, { name: "asc" }],
            include: {
              _count: {
                select: {
                  products: { where: { erpActive: true, isActive: true } },
                },
              },
            },
          },
        },
      }),
      getPendingReservedStockMap(),
      getActiveDiscounts(),
    ]);

  const rubros: BackendRubro[] = categories.map((cat) => ({
    id: cat.id,
    codigo: cat.erpCode || undefined,
    slug: cat.slug,
    nombre: cat.name,
    cantidadProductos: cat._count.products,
    subrubros: cat.subCategories.map((sub) => ({
      id: sub.id,
      codigo: sub.erpCode || undefined,
      slug: sub.slug,
      nombre: sub.name,
      rubroId: cat.id,
      cantidadProductos: sub._count.products,
    })),
  }));

  const productos = products.map((record) =>
    mapProductToBackendProduct(record, reservedMap.get(record.id) || 0, activeDiscounts),
  );

  const totalPaginas = Math.ceil(total / limite) || 1;
  const ordenesDisponibles = [
    { clave: "destacado", etiqueta: "Destacados" },
    { clave: "precio_asc", etiqueta: "Precio: menor a mayor" },
    { clave: "precio_desc", etiqueta: "Precio: mayor a menor" },
    { clave: "nombre_asc", etiqueta: "A - Z" },
    { clave: "nombre_desc", etiqueta: "Z - A" },
    { clave: "mas_nuevo", etiqueta: "Más nuevo al más viejo" },
    { clave: "mas_viejo", etiqueta: "Más viejo al más nuevo" },
  ];

  return {
    productos,
    total,
    pagina,
    limite,
    totalPaginas,
    rubros,
    marcasDisponibles: brandRows.map((b) => b.name),
    precioMinimo: priceBounds._min.price ?? 0,
    precioMaximo: priceBounds._max.price ?? 0,
    ordenesDisponibles,
  };
}

export async function getBackendProductBySlug(slug: string): Promise<BackendProduct | null> {
  const clean = decodeURIComponent(slug).trim();
  const [record, reservedMap, activeDiscounts] = await Promise.all([
    prisma.product.findFirst({
      where: {
        erpActive: true,
        isActive: true,
        OR: [{ slug: clean }, { id: clean }, { sku: clean }],
      },
      include: PRODUCT_PUBLIC_INCLUDE,
    }),
    getPendingReservedStockMap(),
    getActiveDiscounts(),
  ]);

  if (!record) return null;
  return mapProductToBackendProduct(record, reservedMap.get(record.id) || 0, activeDiscounts);
}

export async function getBackendRelatedProducts(
  productId: string,
  limit = 4,
): Promise<BackendProduct[]> {
  const safeLimit = Math.min(20, Math.max(1, limit));
  const current = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, categoryId: true, subCategoryId: true, brandId: true },
  });

  const [reservedMap, activeDiscounts] = await Promise.all([
    getPendingReservedStockMap(),
    getActiveDiscounts(),
  ]);

  const orFilters: Prisma.ProductWhereInput[] = [];
  if (current?.categoryId) orFilters.push({ categoryId: current.categoryId });
  if (current?.subCategoryId) orFilters.push({ subCategoryId: current.subCategoryId });
  if (current?.brandId) orFilters.push({ brandId: current.brandId });

  const related = await prisma.product.findMany({
    where: {
      erpActive: true,
      isActive: true,
      id: { not: productId },
      ...(orFilters.length > 0 ? { OR: orFilters } : {}),
    },
    include: PRODUCT_PUBLIC_INCLUDE,
    orderBy: [{ isFeatured: "desc" }, { name: "asc" }],
    take: safeLimit,
  });

  if (related.length < safeLimit) {
    const excludeIds = [productId, ...related.map((p) => p.id)];
    const fallback = await prisma.product.findMany({
      where: {
        erpActive: true,
        isActive: true,
        id: { notIn: excludeIds },
      },
      include: PRODUCT_PUBLIC_INCLUDE,
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      take: safeLimit - related.length,
    });
    related.push(...fallback);
  }

  return related.map((record) =>
    mapProductToBackendProduct(record, reservedMap.get(record.id) || 0, activeDiscounts),
  );
}
