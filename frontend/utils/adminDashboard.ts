import { tracksProductStock } from "./wholesale";

export interface DashboardProductInput {
  id: string;
  nombre: string;
  precioSistema: number;
  stock: number;
  esSuelto: boolean;
  controlarStock?: boolean;
  rubroId: string;
  imagenes: string[];
  activo: boolean;
  erpActive?: boolean;
}

export interface DashboardOrderItemInput {
  productId: string;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
}

export interface DashboardOrderInput {
  diasAtras: number;
  estado: string;
  items: DashboardOrderItemInput[];
}

export interface CatalogAlertGroup {
  id: "SIN_PRECIO" | "BAJA_APOLO" | "OCULTOS" | "SIN_STOCK" | "SIN_RUBRO" | "SIN_FOTO";
  count: number;
  label: string;
  href: string;
  critical: boolean;
}

export interface TopSellingProductEntry {
  productId: string;
  nombre: string;
  precio: number;
  imagen?: string;
  cantidad: number;
  hasProductLink: boolean;
}

export interface TopViewedProductEntry<T extends DashboardProductInput> {
  prod: T;
  vistas: number;
}

const DEFAULT_TOP_LIMIT = 6;

function isActiveInCatalog(product: Pick<DashboardProductInput, "activo" | "erpActive">): boolean {
  return Boolean(product.activo && product.erpActive !== false);
}

/**
 * Counts products that are actually visible to shoppers in the public catalog
 * (active in both Apolo and the web admin, and with a price greater than 0).
 */
export function countVisibleStoreProducts(products: DashboardProductInput[]): number {
  return products.filter((product) => isActiveInCatalog(product) && product.precioSistema > 0)
    .length;
}

/**
 * Counts products that are currently hidden from the public storefront for any reason
 * (inactive in Apolo, manually hidden in web admin, or price <= 0).
 */
export function countHiddenStoreProducts(products: DashboardProductInput[]): number {
  return Math.max(0, products.length - countVisibleStoreProducts(products));
}

/**
 * Counts active products with zero stock under the current tracking rules.
 */
export function countOutOfStockActiveProducts(products: DashboardProductInput[]): number {
  return products.filter(
    (product) => isActiveInCatalog(product) && tracksProductStock(product) && product.stock <= 0,
  ).length;
}

function pluralizeProduct(count: number, suffix: string): string {
  return `${count} ${count === 1 ? "producto" : "productos"} ${suffix}`;
}

/**
 * Groups catalog issues by alert type instead of repeating per-product rows,
 * linking each group directly to the filtered Products table.
 */
export function buildCatalogAlertSummary(products: DashboardProductInput[]): CatalogAlertGroup[] {
  let bajaApolo = 0;
  let ocultos = 0;
  let sinPrecio = 0;
  let sinStock = 0;
  let sinRubro = 0;
  let sinFoto = 0;

  for (const product of products) {
    if (product.erpActive === false) {
      bajaApolo += 1;
      continue;
    }
    if (!product.activo) {
      ocultos += 1;
      continue;
    }
    if (!product.precioSistema || product.precioSistema <= 0) {
      sinPrecio += 1;
    }
    if (tracksProductStock(product) && product.stock <= 0) {
      sinStock += 1;
    }
    if (!product.rubroId) {
      sinRubro += 1;
    }
    if (!product.imagenes || product.imagenes.length === 0) {
      sinFoto += 1;
    }
  }

  const groups: CatalogAlertGroup[] = [];

  if (sinPrecio > 0) {
    groups.push({
      id: "SIN_PRECIO",
      count: sinPrecio,
      label: pluralizeProduct(sinPrecio, "sin precio (no visibles en la web)"),
      href: "/admin/productos?filtro=SIN_PRECIO",
      critical: true,
    });
  }

  if (bajaApolo > 0) {
    groups.push({
      id: "BAJA_APOLO",
      count: bajaApolo,
      label: pluralizeProduct(bajaApolo, "desactivados en Apollo (no visibles en la web)"),
      href: "/admin/productos?filtro=BAJA_APOLO",
      critical: true,
    });
  }

  if (ocultos > 0) {
    groups.push({
      id: "OCULTOS",
      count: ocultos,
      label: pluralizeProduct(ocultos, "ocultos manualmente (no visibles en la web)"),
      href: "/admin/productos?filtro=OCULTOS",
      critical: false,
    });
  }

  if (sinStock > 0) {
    groups.push({
      id: "SIN_STOCK",
      count: sinStock,
      label: pluralizeProduct(sinStock, "sin stock"),
      href: "/admin/productos?filtro=SIN_STOCK",
      critical: true,
    });
  }

  if (sinRubro > 0) {
    groups.push({
      id: "SIN_RUBRO",
      count: sinRubro,
      label: pluralizeProduct(sinRubro, "sin rubro"),
      href: "/admin/productos?rubro=SIN_RUBRO",
      critical: false,
    });
  }

  if (sinFoto > 0) {
    groups.push({
      id: "SIN_FOTO",
      count: sinFoto,
      label: pluralizeProduct(sinFoto, "sin foto"),
      href: "/admin/productos?filtro=SIN_FOTO",
      critical: false,
    });
  }

  return groups;
}

/**
 * Computes real top-selling products from non-cancelled orders in the selected period.
 * Returns an empty list when no units were sold instead of fabricating a minimum of 1.
 */
export function computeTopSellingProducts(
  products: DashboardProductInput[],
  orders: DashboardOrderInput[],
  periodDays: number,
  limit: number = DEFAULT_TOP_LIMIT,
): TopSellingProductEntry[] {
  const productById = new Map(products.map((product) => [product.id, product]));
  const salesByProduct = new Map<string, TopSellingProductEntry>();

  for (const order of orders) {
    if (order.diasAtras > periodDays || order.estado === "Cancelado") continue;

    for (const item of order.items) {
      const qty = Math.floor(Number(item.cantidad) || 0);
      if (!item.productId || qty <= 0) continue;

      const existing = salesByProduct.get(item.productId);
      if (existing) {
        existing.cantidad += qty;
        continue;
      }

      const catalogProduct = productById.get(item.productId);
      salesByProduct.set(item.productId, {
        productId: item.productId,
        nombre: catalogProduct?.nombre || item.nombre,
        precio: catalogProduct?.precioSistema ?? item.precioUnitario,
        imagen: catalogProduct?.imagenes?.[0],
        cantidad: qty,
        hasProductLink: Boolean(catalogProduct),
      });
    }
  }

  return Array.from(salesByProduct.values())
    .sort((a, b) => b.cantidad - a.cantidad || a.nombre.localeCompare(b.nombre, "es"))
    .slice(0, limit);
}

/**
 * Computes top-viewed products excluding items with zero views.
 */
export function computeTopViewedProducts<T extends DashboardProductInput>(
  products: T[],
  getViewsCount: (productId: string, days: number) => number,
  periodDays: number,
  limit: number = DEFAULT_TOP_LIMIT,
): TopViewedProductEntry<T>[] {
  return products
    .map((prod) => ({
      prod,
      vistas: getViewsCount(prod.id, periodDays),
    }))
    .filter((entry) => entry.vistas > 0)
    .sort((a, b) => b.vistas - a.vistas || a.prod.nombre.localeCompare(b.prod.nombre, "es"))
    .slice(0, limit);
}
