import type {
  AdminDiscount,
  AdminMarca,
  AdminProduct,
  AdminRubro,
  AdminStoreConfig,
  AdminSubrubro,
} from "@/frontend/context/AdminCatalogContext";
import { getProductActiveDiscount } from "@/frontend/context/AdminCatalogContext";
import {
  calculateTransferPrice,
  getStoredPromotionConfig,
  StorePromotionConfig,
} from "@/frontend/utils/store";
import { toSafeImageSrc } from "@/frontend/utils/safeUrl";
import type { Product } from "@/types";

/**
 * Punto único de configuración para alternar entre datos de ejemplo (mock/panel local)
 * y datos reales de backend/API sin modificar componentes de la tienda.
 */
export type DataSourceMode = "mock" | "api";

export const DATA_SOURCE: DataSourceMode =
  process.env.NEXT_PUBLIC_DATA_SOURCE === "mock" ? "mock" : "api";

export const DEFAULT_PRODUCT_PLACEHOLDER = "/images/products/placeholder.svg";

const CATEGORY_PLACEHOLDERS = {
  accessories: "/images/products/placeholder-accessories.svg",
  paper: "/images/products/placeholder-paper.svg",
  spray: "/images/products/placeholder-spray.svg",
  chemical: "/images/products/bidon.svg",
} as const;

/**
 * Returns a neutral category-appropriate placeholder SVG when a product does not yet have a real photo.
 */
export function getCategoryPlaceholderImage(
  categorySlugOrName?: string,
  productName?: string,
): string {
  const hint = `${categorySlugOrName || ""} ${productName || ""}`.toLowerCase();

  if (
    hint.includes("accesorio") ||
    hint.includes("mopa") ||
    hint.includes("escoba") ||
    hint.includes("secador") ||
    hint.includes("trapo")
  ) {
    return CATEGORY_PLACEHOLDERS.accessories;
  }

  if (
    hint.includes("papel") ||
    hint.includes("toalla") ||
    hint.includes("servilleta") ||
    hint.includes("institucional")
  ) {
    return CATEGORY_PLACEHOLDERS.paper;
  }

  if (hint.includes("gatillo") || hint.includes("limpiavidrios") || hint.includes("spray")) {
    return CATEGORY_PLACEHOLDERS.spray;
  }

  if (
    hint.includes("quimico") ||
    hint.includes("cloro") ||
    hint.includes("piscina") ||
    hint.includes("desinfec") ||
    hint.includes("detergente") ||
    hint.includes("desengrasante") ||
    hint.includes("suelto")
  ) {
    return CATEGORY_PLACEHOLDERS.chemical;
  }

  return DEFAULT_PRODUCT_PLACEHOLDER;
}

const KNOWN_PRODUCT_SLUGS: Record<string, string> = {
  p1: "cloro-liquido-10l",
  p2: "detergente-enzimatico",
  p3: "desengrasante-industrial",
  p4: "limpiavidrios-gatillo",
  p5: "alcohol-en-gel-5l",
  p6: "papel-higienico-industrial",
  p7: "cloro-puro-suelto-5l",
  p8: "desengrasante-industrial-suelto-5l",
  p9: "alguicida-concentrado-piscinas-5l",
  p10: "clarificador-decantador-5l",
  p11: "jabon-liquido-manos-antibacterial-5l",
  p12: "toallas-papel-intercaladas-x2500",
  p13: "desinfectante-amonio-cuaternario-5l",
  p14: "mopa-microfibra-industrial",
  p15: "desodorante-pisos-lavanda-suelto-5l",
  p16: "cera-autobrillo-incolora-5l",
};

export function normalizeSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 -]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function buildProductSlug(product: Pick<AdminProduct, "id" | "nombre">): string {
  if (KNOWN_PRODUCT_SLUGS[product.id]) {
    return KNOWN_PRODUCT_SLUGS[product.id];
  }
  const base = normalizeSlug(product.nombre || "producto");
  return `${base}-${product.id}`;
}

export function sanitizeImageUrl(url?: string | null): string | null {
  if (!url || !url.trim()) return null;
  if (url.includes("/images/media_") || url.includes("/images/uploaded_media_")) {
    return "/images/products/bidon.svg";
  }
  const safe = toSafeImageSrc(url, "");
  return safe || null;
}

export function isProductVisibleInStore(product: AdminProduct): boolean {
  return Boolean(product.activo && product.precioSistema > 0);
}

/**
 * Comparación alfabética en español ignorando acentos y mayúsculas.
 */
export function compareSpanish(a: string, b: string): number {
  return a.localeCompare(b, "es", { sensitivity: "base" });
}

export interface StoreSubcategory {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
}

export interface StoreCategory {
  id: string;
  name: string;
  slug: string;
  subcategories: StoreSubcategory[];
  isOther?: boolean;
}

export interface StoreBrand {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string;
}

export interface StoreProduct {
  id: string;
  slug: string;
  sku: string;
  name: string;
  description: string;
  instructions?: string;
  warnings?: string;
  suitableSurfaces?: string;
  presentation?: string;
  brand?: string;
  brandSlug?: string;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  subcategory?: {
    id: string;
    name: string;
    slug: string;
  };
  price: number;
  originalPrice?: number;
  discountPercentage?: number;
  transferPrice?: number;
  transferDiscountPercent?: number;
  inStock: boolean;
  stock: number;
  isBulk: boolean;
  trackStock?: boolean;
  isFeatured: boolean;
  images: string[];
}

export function getEffectiveTransferPrice(
  finalPrice: number,
  hasProductDiscount: boolean,
  transferDiscountPercent?: number | null,
  stackWithProductDiscounts?: boolean,
): { transferPrice?: number; appliedPercent?: number } {
  if (!transferDiscountPercent || transferDiscountPercent <= 0) {
    return {};
  }
  // Respeta la regla de descuentos combinados configurada en el panel
  if (hasProductDiscount && stackWithProductDiscounts === false) {
    return {};
  }
  const transferPrice = calculateTransferPrice(finalPrice, transferDiscountPercent);
  if (transferPrice >= finalPrice) {
    return {};
  }
  return {
    transferPrice,
    appliedPercent: transferDiscountPercent,
  };
}

export function getVisibleCategoriesWithProducts(
  rubros: AdminRubro[],
  subrubros: AdminSubrubro[],
  productos: AdminProduct[],
): StoreCategory[] {
  const useLoadedProducts = productos.length > 0;
  const visibleProducts = useLoadedProducts ? productos.filter(isProductVisibleInStore) : [];
  const activeRubroIds = new Set(rubros.filter((r) => r.activo).map((r) => r.id));

  const categoriesWithProducts: StoreCategory[] = rubros
    .filter((r) => r.activo)
    .filter((r) =>
      useLoadedProducts
        ? visibleProducts.some((p) => p.rubroId === r.id)
        : (r.cantidadProductos ?? 0) > 0,
    )
    .sort((a, b) => compareSpanish(a.nombre, b.nombre))
    .map((r) => ({
      id: r.id,
      name: r.nombre,
      slug: r.slug,
      subcategories: subrubros
        .filter((s) => s.rubroId === r.id && s.activo)
        .filter((s) =>
          useLoadedProducts
            ? visibleProducts.some((p) => p.subrubroId === s.id)
            : (s.cantidadProductos ?? 0) > 0,
        )
        .sort((a, b) => compareSpanish(a.nombre, b.nombre))
        .map((s) => ({
          id: s.id,
          name: s.nombre,
          slug: s.slug,
          categoryId: r.id,
        })),
    }));

  const hasUncategorized = useLoadedProducts
    ? visibleProducts.some((p) => !p.rubroId || !activeRubroIds.has(p.rubroId))
    : false;

  if (hasUncategorized) {
    categoriesWithProducts.push({
      id: "otros",
      name: "Otros",
      slug: "otros",
      subcategories: [],
      isOther: true,
    });
  }

  return categoriesWithProducts;
}

export function getVisibleBrands(marcas: AdminMarca[], productos: AdminProduct[]): StoreBrand[] {
  const useLoadedProducts = productos.length > 0;
  if (!useLoadedProducts) {
    return marcas
      .filter((m) => m.activo && (m.cantidadProductos ?? 0) > 0)
      .sort((a, b) => compareSpanish(a.nombre, b.nombre))
      .map((m) => ({
        id: m.id,
        name: m.nombre,
        slug: m.slug,
        logoUrl: m.logoUrl || undefined,
      }));
  }
  const visibleProducts = productos.filter(isProductVisibleInStore);
  const usedBrandIds = new Set(visibleProducts.map((p) => p.marcaId).filter(Boolean));
  return marcas
    .filter((m) => m.activo && (usedBrandIds.size === 0 || usedBrandIds.has(m.id)))
    .sort((a, b) => compareSpanish(a.nombre, b.nombre))
    .map((m) => ({
      id: m.id,
      name: m.nombre,
      slug: m.slug,
      logoUrl: m.logoUrl || undefined,
    }));
}

export function mapAdminProductToStoreProduct(
  prod: AdminProduct,
  rubros: AdminRubro[],
  subrubros: AdminSubrubro[],
  marcas: AdminMarca[],
  descuentos: AdminDiscount[],
  storeConfig: AdminStoreConfig,
  promoConfig?: StorePromotionConfig,
): StoreProduct {
  const rubro = rubros.find((r) => r.id === prod.rubroId && r.activo);
  const subrubro = prod.subrubroId
    ? subrubros.find((s) => s.id === prod.subrubroId && s.activo)
    : undefined;
  const marca = prod.marcaId ? marcas.find((m) => m.id === prod.marcaId && m.activo) : undefined;

  const activeDisc = getProductActiveDiscount(prod, descuentos);
  const finalPrice = activeDisc
    ? Math.round(activeDisc.finalPrice)
    : Math.round(prod.precioSistema);
  const hasProductDiscount = Boolean(activeDisc && finalPrice < prod.precioSistema);
  const originalPrice = hasProductDiscount ? Math.round(prod.precioSistema) : undefined;
  const discountPercentage =
    hasProductDiscount && originalPrice && originalPrice > 0
      ? Math.round(((originalPrice - finalPrice) / originalPrice) * 100)
      : undefined;

  const transferEnabled = storeConfig.mediosPago.some(
    (m) => m.id === "transferencia" && m.habilitado,
  );
  const effectivePromo = promoConfig ?? getStoredPromotionConfig();
  const { transferPrice, appliedPercent } = transferEnabled
    ? getEffectiveTransferPrice(
        finalPrice,
        hasProductDiscount,
        storeConfig.descuentoTransferenciaPorcentaje,
        effectivePromo.stackWithProductDiscounts,
      )
    : {};

  const categoryPlaceholder = getCategoryPlaceholderImage(
    rubro?.slug || rubro?.nombre,
    prod.nombre,
  );
  const rawSanitizedImages = (prod.imagenes || [])
    .map((img) => sanitizeImageUrl(img))
    .filter((img): img is string => Boolean(img));
  const sanitizedImages =
    rawSanitizedImages.length > 0 &&
    !(rawSanitizedImages.length === 1 && rawSanitizedImages[0] === "/images/products/bidon.svg")
      ? rawSanitizedImages
      : [categoryPlaceholder];

  return {
    id: prod.id,
    slug: buildProductSlug(prod),
    sku: prod.sku,
    name: prod.nombre || "Producto sin nombre",
    description: prod.descripcion || "",
    instructions: prod.modoDeUso || undefined,
    warnings: prod.advertencias || undefined,
    suitableSurfaces: prod.superficiesAptas || undefined,
    presentation: prod.presentacion || undefined,
    brand: marca?.nombre,
    brandSlug: marca?.slug,
    category: rubro
      ? { id: rubro.id, name: rubro.nombre, slug: rubro.slug }
      : { id: "otros", name: "Otros", slug: "otros" },
    subcategory: subrubro
      ? { id: subrubro.id, name: subrubro.nombre, slug: subrubro.slug }
      : undefined,
    price: finalPrice,
    originalPrice,
    discountPercentage,
    transferPrice,
    transferDiscountPercent: appliedPercent,
    inStock: prod.stock > 0,
    stock: prod.stock,
    isBulk: Boolean(prod.esSuelto),
    trackStock: Boolean(prod.controlarStock),
    isFeatured: Boolean(prod.destacado),
    images: sanitizedImages,
  };
}

export function mapStoreProductToCartProduct(product: StoreProduct): Product {
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    description: product.description,
    price: product.price,
    originalPrice: product.originalPrice,
    categoryId: product.category.id,
    categoryName: product.category.name,
    categorySlug: product.category.slug,
    images: product.images.length > 0 ? product.images : [DEFAULT_PRODUCT_PLACEHOLDER],
    inStock: product.inStock,
    badges: product.isBulk ? ["Suelto"] : [],
    sku: product.sku,
    brand: product.brand,
    isBulk: product.isBulk,
    trackStock: Boolean(product.trackStock),
    bulkPresentation: product.presentation,
    requiresStockInquiry: false,
    stock: product.stock,
  };
}

export type CatalogSortOption =
  "destacados" | "precio_asc" | "precio_desc" | "nombre_asc" | "nombre_desc" | "mas_nuevo";

export interface CatalogFilterParams {
  rubro?: string;
  subrubro?: string;
  marcas?: string[];
  precioMin?: number;
  precioMax?: number;
  q?: string;
  destacados?: boolean;
  soloOfertas?: boolean;
  orden?: CatalogSortOption;
  pagina?: number;
  limite?: number;
}

export function filterAndSortStoreProducts(
  products: StoreProduct[],
  filters: CatalogFilterParams,
): {
  items: StoreProduct[];
  total: number;
  page: number;
  totalPages: number;
  minPrice: number;
  maxPrice: number;
  availableBrands: string[];
} {
  let list = [...products];

  if (filters.destacados) {
    list = list.filter((p) => p.isFeatured);
  }

  if (filters.soloOfertas) {
    list = list.filter((p) => Boolean(p.discountPercentage && p.discountPercentage > 0));
  }

  if (filters.rubro) {
    const target = filters.rubro.toLowerCase();
    list = list.filter((p) => p.category.slug.toLowerCase() === target);
  }

  if (filters.subrubro) {
    const target = filters.subrubro.toLowerCase();
    list = list.filter((p) => p.subcategory?.slug.toLowerCase() === target);
  }

  if (filters.q && filters.q.trim()) {
    const q = filters.q.trim().toLowerCase();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.brand || "").toLowerCase().includes(q) ||
        p.category.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q),
    );
  }

  const pricesBeforeRange = list.map((p) => p.price);
  const minPrice = pricesBeforeRange.length > 0 ? Math.min(...pricesBeforeRange) : 0;
  const maxPrice = pricesBeforeRange.length > 0 ? Math.max(...pricesBeforeRange) : 0;
  const availableBrands = Array.from(
    new Set(list.map((p) => p.brand).filter((b): b is string => Boolean(b))),
  ).sort(compareSpanish);

  if (filters.marcas && filters.marcas.length > 0) {
    const selected = new Set(filters.marcas.map((m) => normalizeSlug(m)));
    list = list.filter(
      (p) =>
        (p.brand && selected.has(normalizeSlug(p.brand))) ||
        (p.brandSlug && selected.has(p.brandSlug.toLowerCase())),
    );
  }

  if (typeof filters.precioMin === "number" && !Number.isNaN(filters.precioMin)) {
    list = list.filter((p) => p.price >= filters.precioMin!);
  }

  if (typeof filters.precioMax === "number" && !Number.isNaN(filters.precioMax)) {
    list = list.filter((p) => p.price <= filters.precioMax!);
  }

  const sort = filters.orden || "destacados";
  list.sort((a, b) => {
    if (sort === "precio_asc") return a.price - b.price;
    if (sort === "precio_desc") return b.price - a.price;
    if (sort === "nombre_asc") return compareSpanish(a.name, b.name);
    if (sort === "nombre_desc") return compareSpanish(b.name, a.name);
    if (sort === "mas_nuevo") return b.id.localeCompare(a.id, "es", { numeric: true });
    // Default: Destacados primero, luego A-Z
    if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
    return compareSpanish(a.name, b.name);
  });

  const limit = filters.limite || 12;
  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(Math.max(1, filters.pagina || 1), totalPages);
  const start = (page - 1) * limit;

  return {
    items: list.slice(start, start + limit),
    total,
    page,
    totalPages,
    minPrice,
    maxPrice,
    availableBrands,
  };
}
