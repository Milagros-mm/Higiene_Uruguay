import { prisma } from "@/backend/db/prisma";
import { PROMO_CONFIG_KEY, STORE_CONFIG_KEY } from "@/backend/services/storeConfigConstants";
import { applyBestDiscount, getActiveDiscounts } from "@/backend/services/discountUtils";
import {
  computeVisualStock,
  getPendingReservedStockMap,
} from "@/backend/services/stockAvailability";
import type { BackendProduct } from "@/backend/types/catalog";
import { adaptBackendProduct, type FrontendProduct } from "@/frontend/adapters/productAdapter";

const DEFAULT_TRANSFER_DISCOUNT_RATIO = 0.9;
const DEFAULT_PRODUCT_IMAGE = "/images/products/placeholder.svg";
const MAX_HOME_FEATURED = 8;

function safeParseJson<T>(raw: string | null | undefined): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function compareSpanish(a: string, b: string): number {
  return a.localeCompare(b, "es", { sensitivity: "base" });
}

export interface PublicHomeCategory {
  id: string;
  name: string;
  slug: string;
}

export interface PublicHomeBrand {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string;
}

export interface PublicHomeData {
  storeConfig: Record<string, unknown> | null;
  promoConfig: Record<string, unknown> | null;
  categories: PublicHomeCategory[];
  brands: PublicHomeBrand[];
  featuredProducts: FrontendProduct[];
}

/**
 * Loads only the lightweight snapshot needed to render the Home page on the server,
 * avoiding a full 1,300-product client fetch on initial visit.
 */
export async function getPublicHomeData(): Promise<PublicHomeData> {
  const visibleProductWhere = {
    erpActive: true,
    isActive: true,
    price: { gt: 0 },
  };

  const [configRows, categoriesRaw, brandsRaw, featuredRaw, activeDiscounts, reservedMap] =
    await Promise.all([
      prisma.siteConfig.findMany({
        where: { key: { in: [STORE_CONFIG_KEY, PROMO_CONFIG_KEY] } },
        select: { key: true, value: true },
      }),
      prisma.category.findMany({
        where: {
          isActive: true,
          products: { some: visibleProductWhere },
        },
        select: { id: true, name: true, slug: true },
      }),
      prisma.brand.findMany({
        where: {
          isActive: true,
          products: { some: visibleProductWhere },
        },
        select: { id: true, name: true, slug: true, logoUrl: true },
      }),
      prisma.product.findMany({
        where: visibleProductWhere,
        include: {
          category: true,
          subCategory: true,
          brand: true,
          images: { orderBy: { order: "asc" } },
        },
        orderBy: [{ isFeatured: "desc" }, { name: "asc" }],
        take: MAX_HOME_FEATURED,
      }),
      getActiveDiscounts(),
      getPendingReservedStockMap(),
    ]);

  const storeRow = configRows.find((r) => r.key === STORE_CONFIG_KEY);
  const promoRow = configRows.find((r) => r.key === PROMO_CONFIG_KEY);

  const parsedStore = safeParseJson<Record<string, unknown>>(storeRow?.value);
  if (parsedStore && "usuariosPanel" in parsedStore) {
    delete parsedStore.usuariosPanel;
  }
  const parsedPromo = safeParseJson<Record<string, unknown>>(promoRow?.value);

  const transferPercentRaw =
    parsedStore && typeof parsedStore.descuentoTransferenciaPorcentaje === "number"
      ? parsedStore.descuentoTransferenciaPorcentaje
      : 0;
  const transferRatio =
    transferPercentRaw > 0 && transferPercentRaw < 100
      ? 1 - transferPercentRaw / 100
      : DEFAULT_TRANSFER_DISCOUNT_RATIO;

  const categories: PublicHomeCategory[] = categoriesRaw.sort((a, b) =>
    compareSpanish(a.name, b.name),
  );

  const brands: PublicHomeBrand[] = brandsRaw
    .sort((a, b) => compareSpanish(a.name, b.name))
    .map((b) => ({
      id: b.id,
      name: b.name,
      slug: b.slug,
      logoUrl: b.logoUrl || undefined,
    }));

  const featuredProducts: FrontendProduct[] = featuredRaw.map((record) => {
    const { availableStock, inStock } = computeVisualStock(
      record.stock,
      record.trackStock,
      reservedMap.get(record.id) || 0,
    );
    const discountResult = applyBestDiscount(
      record.price,
      record.id,
      record.categoryId,
      activeDiscounts,
    );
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
    if (record.imageUrl) imagenes.push(record.imageUrl);
    for (const url of gallery) {
      if (!imagenes.includes(url)) imagenes.push(url);
    }
    if (imagenes.length === 0) imagenes.push(DEFAULT_PRODUCT_IMAGE);

    const backendItem: BackendProduct = {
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
      precioTransferencia: transferPercentRaw > 0 ? Math.round(precio * transferRatio) : undefined,
      enStock: inStock,
      stockCantidad: availableStock,
      imagenes,
      imagenEsIlustrativa: imagenes.length === 1 && imagenes[0] === DEFAULT_PRODUCT_IMAGE,
      insignia: !inStock
        ? "sin_stock"
        : descuentoPorcentaje && descuentoPorcentaje > 0
          ? "oferta"
          : undefined,
      fechaCreacion: record.createdAt.toISOString(),
    };

    return adaptBackendProduct(backendItem);
  });

  return {
    storeConfig: parsedStore,
    promoConfig: parsedPromo,
    categories,
    brands,
    featuredProducts,
  };
}
