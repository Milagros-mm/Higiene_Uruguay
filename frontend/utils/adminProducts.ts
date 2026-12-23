import { tracksProductStock } from "./wholesale";

export type AdminProductQuickFilter =
  | "TODOS"
  | "VISIBLES_WEB"
  | "NO_VISIBLES"
  | "DESTACADOS"
  | "SIN_STOCK"
  | "SIN_PRECIO"
  | "BAJA_APOLO"
  | "SIN_FOTO"
  | "OCULTOS"
  | "SUELTOS";

export type AdminProductSortOption =
  "RECIENTES" | "NOMBRE_ASC" | "NOMBRE_DESC" | "PRECIO_ASC" | "PRECIO_DESC";

export interface AdminFilterableProduct {
  id: string;
  nombre: string;
  sku: string;
  barcode?: string;
  rubroId: string;
  marcaId?: string;
  precioSistema: number;
  stock: number;
  esSuelto: boolean;
  controlarStock?: boolean;
  imagenes: string[];
  activo: boolean;
  erpActive?: boolean;
  destacado: boolean;
}

export interface AdminProductFilterOptions {
  query: string;
  rubroFilter: string;
  marcaFilter: string;
  quickFilter: AdminProductQuickFilter;
  sortBy: AdminProductSortOption;
}

function compareSpanishNames(a: string, b: string): number {
  return a.localeCompare(b, "es", { sensitivity: "base" });
}

export function filterAndSortAdminProducts<T extends AdminFilterableProduct>(
  products: T[],
  options: AdminProductFilterOptions,
): T[] {
  const q = options.query.toLowerCase().trim();

  const filtered = products.filter((p) => {
    const matchesSearch =
      !q ||
      p.nombre.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      (p.barcode || "").toLowerCase().includes(q);

    const matchesRubro =
      options.rubroFilter === "TODOS"
        ? true
        : options.rubroFilter === "SIN_RUBRO"
          ? !p.rubroId
          : p.rubroId === options.rubroFilter;

    const matchesMarca =
      options.marcaFilter === "TODAS"
        ? true
        : options.marcaFilter === "SIN_MARCA"
          ? !p.marcaId
          : p.marcaId === options.marcaFilter;

    let matchesQuick = true;
    const isVisibleInWeb = Boolean(p.activo && p.erpActive !== false && p.precioSistema > 0);
    if (options.quickFilter === "VISIBLES_WEB") matchesQuick = isVisibleInWeb;
    else if (options.quickFilter === "NO_VISIBLES") matchesQuick = !isVisibleInWeb;
    else if (options.quickFilter === "DESTACADOS") matchesQuick = Boolean(p.destacado);
    else if (options.quickFilter === "SIN_STOCK")
      matchesQuick = tracksProductStock(p) && p.stock <= 0;
    else if (options.quickFilter === "SIN_PRECIO")
      matchesQuick = !p.precioSistema || p.precioSistema <= 0;
    else if (options.quickFilter === "BAJA_APOLO") matchesQuick = p.erpActive === false;
    else if (options.quickFilter === "SIN_FOTO")
      matchesQuick = !p.imagenes || p.imagenes.length === 0;
    else if (options.quickFilter === "OCULTOS") matchesQuick = !p.activo;
    else if (options.quickFilter === "SUELTOS") matchesQuick = p.esSuelto;

    return matchesSearch && matchesRubro && matchesMarca && matchesQuick;
  });

  if (options.sortBy === "RECIENTES") {
    return filtered;
  }

  return [...filtered].sort((a, b) => {
    if (options.sortBy === "NOMBRE_ASC") {
      return compareSpanishNames(a.nombre, b.nombre);
    }
    if (options.sortBy === "NOMBRE_DESC") {
      return compareSpanishNames(b.nombre, a.nombre);
    }
    if (options.sortBy === "PRECIO_ASC") {
      return a.precioSistema - b.precioSistema || compareSpanishNames(a.nombre, b.nombre);
    }
    return b.precioSistema - a.precioSistema || compareSpanishNames(a.nombre, b.nombre);
  });
}
