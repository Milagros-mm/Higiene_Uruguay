import type {
  AdminCustomer,
  AdminDiscount,
  AdminMarca,
  AdminOrder,
  AdminOrderItem,
  AdminProduct,
  AdminRubro,
  AdminStoreConfig,
  AdminSubrubro,
  AdminSyncLog,
  OrderStatus,
  PaymentStatus,
} from "@/frontend/context/AdminCatalogContext";
import type { StorePromotionConfig } from "@/frontend/utils/store";

interface ApiCategoryItem {
  id: string;
  name: string;
  slug: string;
  description?: string;
  order: number;
  isActive: boolean;
  productCount?: number;
}

interface ApiSubCategoryItem {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description?: string;
  order: number;
  isActive: boolean;
  productCount?: number;
}

interface ApiBrandItem {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
  isActive: boolean;
  productCount?: number;
}

interface ApiProductImageItem {
  url: string;
  publicId?: string | null;
}

interface ApiProductItem {
  id: string;
  sku?: string | null;
  barcode?: string | null;
  erpName?: string | null;
  name: string;
  description?: string | null;
  usageInstructions?: string | null;
  warnings?: string | null;
  suitableSurfaces?: string | null;
  unit?: string | null;
  price: number;
  stock: number;
  stockWithoutValidData?: boolean;
  isBulk: boolean;
  trackStock?: boolean;
  categoryId?: string | null;
  subCategoryId?: string | null;
  brandId?: string | null;
  imageUrl?: string | null;
  imagePublicId?: string | null;
  images?: ApiProductImageItem[];
  isActive: boolean;
  erpActive?: boolean;
  isFeatured?: boolean;
  lastSyncedAt?: string | null;
}

interface ApiSyncEventItem {
  type: "ERROR" | "INTERRUPTED" | "SKIPPED" | "DEACTIVATED";
  sku?: string;
  productId?: string;
  productName?: string;
  whatHappened: string;
  why: string;
  actionRequired: string;
}

interface ApiSyncLogItem {
  id: string;
  runId?: string | null;
  trigger: string;
  status: string;
  totalRead: number;
  createdCount: number;
  updatedCount: number;
  deactivatedCount: number;
  errorCount?: number;
  skippedCount?: number;
  durationMs: number;
  errorMessage?: string | null;
  events?: ApiSyncEventItem[] | null;
  detailsCleanedAt?: string | null;
  createdAt: string;
}

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

function formatDateOnly(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof (data as { error?: unknown }).error === "string"
        ? (data as { error: string }).error
        : "No se pudo completar la operación. Intentá nuevamente.";
    throw new Error(message);
  }
  return data as T;
}

export function mapApiProductToAdmin(item: ApiProductItem): AdminProduct {
  const imagenes: string[] = [];
  const imagePublicIds: Record<string, string> = {};

  if (item.imageUrl) {
    imagenes.push(item.imageUrl);
    if (item.imagePublicId) {
      imagePublicIds[item.imageUrl] = item.imagePublicId;
    }
  }
  for (const img of item.images || []) {
    if (img.url && !imagenes.includes(img.url)) {
      imagenes.push(img.url);
    }
    if (img.url && img.publicId) {
      imagePublicIds[img.url] = img.publicId;
    }
  }

  return {
    id: item.id,
    sku: item.sku || "",
    barcode: item.barcode || "",
    nombreOriginalSistema: item.erpName || "",
    nombre: item.name,
    descripcion: item.description || "",
    modoDeUso: item.usageInstructions || "",
    advertencias: item.warnings || "",
    superficiesAptas: item.suitableSurfaces || "",
    presentacion: item.unit || "",
    precioSistema: item.price,
    stock: item.stock,
    stockSinDato: Boolean(item.stockWithoutValidData),
    esSuelto: item.isBulk,
    controlarStock: Boolean(item.trackStock),
    rubroId: item.categoryId || "",
    subrubroId: item.subCategoryId || undefined,
    marcaId: item.brandId || undefined,
    imagenes,
    imagePublicIds,
    activo: item.isActive,
    erpActive: item.erpActive ?? true,
    destacado: Boolean(item.isFeatured),
    sincronizado: Boolean(item.lastSyncedAt || item.erpName),
    ventas30d: 0,
    consultas30d: 0,
  };
}

export function mapApiSyncLogToAdmin(log: ApiSyncLogItem): AdminSyncLog {
  const resultado: AdminSyncLog["resultado"] =
    log.status === "IN_PROGRESS"
      ? "En curso"
      : log.status === "INTERRUPTED"
        ? "Interrumpida"
        : log.status === "ERROR" || log.status === "PARTIAL"
          ? "Con errores"
          : "Completada";

  const detailParts: string[] = [];
  if (log.totalRead > 0) detailParts.push(`${log.totalRead} leídos en Apollo`);
  if (log.deactivatedCount > 0) detailParts.push(`${log.deactivatedCount} desactivados`);
  if (log.durationMs > 0) detailParts.push(`${(log.durationMs / 1000).toFixed(1)}s`);
  if (log.errorMessage) detailParts.push(log.errorMessage);

  const errorCount = log.errorCount ?? (log.status === "ERROR" ? 1 : 0);
  const events = Array.isArray(log.events) ? log.events : [];

  return {
    id: log.id,
    fecha: formatDateTime(log.createdAt),
    resultado,
    nuevos: log.createdCount,
    actualizados: log.updatedCount,
    desactivados: log.deactivatedCount,
    errores: errorCount,
    conAviso: errorCount,
    totalLeidos: log.totalRead,
    duracionMs: log.durationMs,
    detalleAviso: detailParts.join(" · ") || "Sin novedades.",
    eventos: events.map((ev) => ({
      tipo: ev.type,
      sku: ev.sku,
      productId: ev.productId,
      productName: ev.productName,
      quePaso: ev.whatHappened,
      porQue: ev.why,
      queHacer: ev.actionRequired,
    })),
    eventosOmitidos: log.skippedCount ?? 0,
    detallesLimpiados: Boolean(log.detailsCleanedAt),
  };
}

interface ApiAdminProductsPage {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  products: ApiProductItem[];
}

const ADMIN_PRODUCTS_PAGE_SIZE = 500;

async function fetchAllAdminProducts(): Promise<ApiProductItem[]> {
  const firstPage = await fetchJson<ApiAdminProductsPage>(
    `/api/admin/products?page=1&limit=${ADMIN_PRODUCTS_PAGE_SIZE}`,
  );
  const allProducts = [...firstPage.products];
  const totalPages = Math.max(1, firstPage.totalPages || 1);

  if (totalPages > 1) {
    const remainingPages = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, index) =>
        fetchJson<ApiAdminProductsPage>(
          `/api/admin/products?page=${index + 2}&limit=${ADMIN_PRODUCTS_PAGE_SIZE}`,
        ),
      ),
    );
    for (const pageResult of remainingPages) {
      allProducts.push(...pageResult.products);
    }
  }

  return allProducts;
}

export async function fetchAdminCatalogSnapshot(): Promise<{
  rubros: AdminRubro[];
  subrubros: AdminSubrubro[];
  marcas: AdminMarca[];
  productos: AdminProduct[];
  descuentos: AdminDiscount[];
  pedidos: AdminOrder[];
  syncLogs: AdminSyncLog[];
  syncLogsTotal: number;
  syncLogsHasMore: boolean;
}> {
  const [catRes, subRes, brandRes, rawProducts, discountRes, orderRes, logRes] = await Promise.all([
    fetchJson<{ categories: ApiCategoryItem[] }>("/api/admin/categories"),
    fetchJson<{ subCategories: ApiSubCategoryItem[] }>("/api/admin/subcategories"),
    fetchJson<{ brands: ApiBrandItem[] }>("/api/admin/brands"),
    fetchAllAdminProducts(),
    fetchJson<{ discounts: ApiPublicDiscountItem[] }>("/api/admin/discounts").catch(() => ({
      discounts: [],
    })),
    fetchJson<{ orders: ApiOrderItem[] }>("/api/admin/orders").catch(() => ({ orders: [] })),
    fetchJson<{ logs: ApiSyncLogItem[]; totalLogs?: number; hasMore?: boolean }>(
      "/api/sync/logs?limit=20&offset=0",
    ).catch(() => ({ logs: [], totalLogs: 0, hasMore: false })),
  ]);

  const mappedLogs = logRes.logs.map(mapApiSyncLogToAdmin);
  return {
    rubros: catRes.categories.map((c) => ({
      id: c.id,
      nombre: c.name,
      slug: c.slug,
      descripcion: c.description || "",
      orden: c.order,
      activo: c.isActive,
      cantidadProductos: c.productCount ?? 0,
    })),
    subrubros: subRes.subCategories.map((s) => ({
      id: s.id,
      rubroId: s.categoryId,
      nombre: s.name,
      slug: s.slug,
      descripcion: s.description || "",
      orden: s.order,
      activo: s.isActive,
      cantidadProductos: s.productCount ?? 0,
    })),
    marcas: brandRes.brands.map((b) => ({
      id: b.id,
      nombre: b.name,
      slug: b.slug,
      logoUrl: b.logoUrl || "",
      activo: b.isActive,
      cantidadProductos: b.productCount ?? 0,
    })),
    productos: rawProducts.map(mapApiProductToAdmin),
    descuentos: discountRes.discounts.map(mapApiDiscountToAdmin),
    pedidos: orderRes.orders.map(mapApiOrderToAdmin),
    syncLogs: mappedLogs,
    syncLogsTotal: logRes.totalLogs ?? mappedLogs.length,
    syncLogsHasMore: Boolean(logRes.hasMore),
  };
}

interface ApiPublicDiscountItem {
  id: string;
  name: string;
  targetType: string;
  targetId: string;
  type: string;
  value: number;
  startsAt?: string | null;
  endsAt?: string | null;
  isActive: boolean;
}

interface ApiOrderItem {
  id: string;
  orderNumber?: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  deliveryMode?: string | null;
  deliveryAddress?: string | null;
  notes?: string | null;
  internalNote?: string | null;
  bulkPreference?: string | null;
  items: AdminOrderItem[];
  subtotal?: number;
  discountProducts?: number;
  discountCart?: number;
  total: number;
  paymentMethod: string;
  paymentStatus?: string | null;
  status: string;
  userId?: string | null;
  customerDeletedAt?: string | null;
  createdAt: string;
}

function mapApiDiscountToAdmin(d: ApiPublicDiscountItem): AdminDiscount {
  return {
    id: d.id,
    nombre: d.name,
    aplicaA: d.targetType === "CATEGORY" ? "RUBRO" : "PRODUCTO",
    targetId: d.targetId,
    tipo: d.type === "FIXED_PRICE" ? "PRECIO_FIJO" : "PORCENTAJE",
    valor: d.value,
    fechaInicio: d.startsAt ? d.startsAt.slice(0, 10) : "",
    fechaFin: d.endsAt ? d.endsAt.slice(0, 10) : "",
    activo: d.isActive,
  };
}

function mapDbOrderStatusToAdmin(status: string): OrderStatus {
  if (status === "PENDIENTE" || status === "Pendiente") return "Pendiente";
  if (
    status === "Confirmado" ||
    status === "En preparación" ||
    status === "Listo para retirar o enviar" ||
    status === "Entregado" ||
    status === "Cancelado"
  ) {
    return status;
  }
  return "Pendiente";
}

function mapApiOrderToAdmin(order: ApiOrderItem): AdminOrder {
  const created = new Date(order.createdAt);
  const diasAtras = Number.isNaN(created.getTime())
    ? 0
    : Math.max(0, Math.floor((Date.now() - created.getTime()) / (24 * 60 * 60 * 1000)));

  return {
    id: order.id,
    numero: order.orderNumber || order.id.slice(-6).toUpperCase(),
    fecha: formatDateTime(order.createdAt),
    diasAtras,
    clienteId: order.userId || order.customerPhone,
    clienteNombre: order.customerName,
    clienteTelefono: order.customerPhone,
    clienteEmail: order.customerEmail || undefined,
    clienteCuentaBajaFecha: order.customerDeletedAt
      ? formatDateOnly(order.customerDeletedAt)
      : undefined,
    modalidadEntrega:
      order.deliveryMode === "Envío a domicilio" ? "Envío a domicilio" : "Retiro en local",
    direccionEntrega: order.deliveryAddress || undefined,
    metodoPago: order.paymentMethod,
    pagoEstado: order.paymentStatus === "Confirmado" ? "Confirmado" : "Pendiente",
    notas: order.notes || undefined,
    notaAjusteInterno: order.internalNote || undefined,
    preferenciaSuelto:
      order.bulkPreference === "Quitar del pedido"
        ? "Quitar del pedido"
        : order.bulkPreference === "Consultar reemplazo"
          ? "Consultar reemplazo"
          : undefined,
    items: Array.isArray(order.items) ? order.items : [],
    subtotal: order.subtotal ?? order.total,
    descuentoProductos: order.discountProducts ?? 0,
    descuentoCarrito: order.discountCart ?? 0,
    total: order.total,
    estado: mapDbOrderStatusToAdmin(order.status),
  };
}

export async function fetchPublicCatalogSnapshot(metaOnly = false): Promise<{
  rubros: AdminRubro[];
  subrubros: AdminSubrubro[];
  marcas: AdminMarca[];
  productos: AdminProduct[];
  descuentos: AdminDiscount[];
}> {
  const res = await fetchJson<{
    categories: ApiCategoryItem[];
    subCategories: ApiSubCategoryItem[];
    brands: ApiBrandItem[];
    products: ApiProductItem[];
    discounts: ApiPublicDiscountItem[];
  }>(metaOnly ? "/api/catalog?metaOnly=1" : "/api/catalog");

  return {
    rubros: res.categories.map((c) => ({
      id: c.id,
      nombre: c.name,
      slug: c.slug,
      descripcion: c.description || "",
      orden: c.order,
      activo: c.isActive,
      cantidadProductos: c.productCount ?? 0,
    })),
    subrubros: res.subCategories.map((s) => ({
      id: s.id,
      rubroId: s.categoryId,
      nombre: s.name,
      slug: s.slug,
      descripcion: s.description || "",
      orden: s.order,
      activo: s.isActive,
      cantidadProductos: s.productCount ?? 0,
    })),
    marcas: res.brands.map((b) => ({
      id: b.id,
      nombre: b.name,
      slug: b.slug,
      logoUrl: b.logoUrl || "",
      activo: b.isActive,
      cantidadProductos: b.productCount ?? 0,
    })),
    productos: res.products.map(mapApiProductToAdmin),
    descuentos: (res.discounts || []).map(mapApiDiscountToAdmin),
  };
}

export async function fetchSyncLogsSnapshot(
  limit: number = 20,
  offset: number = 0,
): Promise<{
  logs: AdminSyncLog[];
  totalLogs: number;
  hasMore: boolean;
}> {
  const res = await fetchJson<{
    logs: ApiSyncLogItem[];
    totalLogs?: number;
    hasMore?: boolean;
  }>(`/api/sync/logs?limit=${limit}&offset=${offset}`);
  const mapped = res.logs.map(mapApiSyncLogToAdmin);
  return {
    logs: mapped,
    totalLogs: res.totalLogs ?? mapped.length,
    hasMore: Boolean(res.hasMore),
  };
}

export async function persistAdminCategory(
  data: Omit<AdminRubro, "id" | "slug" | "cantidadProductos"> & { id?: string },
): Promise<AdminRubro> {
  const payload = {
    name: data.nombre.trim(),
    description: data.descripcion?.trim() || null,
    order: data.orden,
    isActive: data.activo,
  };

  if (data.id) {
    const res = await fetchJson<{ category: ApiCategoryItem }>(`/api/admin/categories/${data.id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    return {
      id: res.category.id,
      nombre: res.category.name,
      slug: res.category.slug,
      descripcion: res.category.description || "",
      orden: res.category.order,
      activo: res.category.isActive,
      cantidadProductos: 0,
    };
  }

  const res = await fetchJson<{ category: ApiCategoryItem }>("/api/admin/categories", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return {
    id: res.category.id,
    nombre: res.category.name,
    slug: res.category.slug,
    descripcion: res.category.description || "",
    orden: res.category.order,
    activo: res.category.isActive,
    cantidadProductos: 0,
  };
}

export async function patchAdminCategoryStatus(id: string, isActive: boolean): Promise<void> {
  await fetchJson(`/api/admin/categories/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ isActive }),
  });
}

export async function removeAdminCategory(id: string): Promise<void> {
  await fetchJson(`/api/admin/categories/${id}`, { method: "DELETE" });
}

export async function persistAdminSubCategory(
  data: Omit<AdminSubrubro, "id" | "slug" | "cantidadProductos"> & { id?: string },
): Promise<AdminSubrubro> {
  const payload = {
    categoryId: data.rubroId,
    name: data.nombre.trim(),
    description: data.descripcion?.trim() || null,
    order: data.orden,
    isActive: data.activo,
  };

  if (data.id) {
    const res = await fetchJson<{ subCategory: ApiSubCategoryItem }>(
      `/api/admin/subcategories/${data.id}`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      },
    );
    return {
      id: res.subCategory.id,
      rubroId: res.subCategory.categoryId,
      nombre: res.subCategory.name,
      slug: res.subCategory.slug,
      descripcion: res.subCategory.description || "",
      orden: res.subCategory.order,
      activo: res.subCategory.isActive,
      cantidadProductos: 0,
    };
  }

  const res = await fetchJson<{ subCategory: ApiSubCategoryItem }>("/api/admin/subcategories", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return {
    id: res.subCategory.id,
    rubroId: res.subCategory.categoryId,
    nombre: res.subCategory.name,
    slug: res.subCategory.slug,
    descripcion: res.subCategory.description || "",
    orden: res.subCategory.order,
    activo: res.subCategory.isActive,
    cantidadProductos: 0,
  };
}

export async function patchAdminSubCategoryStatus(id: string, isActive: boolean): Promise<void> {
  await fetchJson(`/api/admin/subcategories/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ isActive }),
  });
}

export async function removeAdminSubCategory(id: string): Promise<void> {
  await fetchJson(`/api/admin/subcategories/${id}`, { method: "DELETE" });
}

export async function persistAdminBrand(
  data: Omit<AdminMarca, "id" | "slug" | "cantidadProductos"> & { id?: string },
): Promise<AdminMarca> {
  const payload = {
    name: data.nombre.trim(),
    logoUrl: data.logoUrl?.trim() || null,
    isActive: data.activo,
  };

  if (data.id) {
    const res = await fetchJson<{ brand: ApiBrandItem }>(`/api/admin/brands/${data.id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    return {
      id: res.brand.id,
      nombre: res.brand.name,
      slug: res.brand.slug,
      logoUrl: res.brand.logoUrl || "",
      activo: res.brand.isActive,
      cantidadProductos: 0,
    };
  }

  const res = await fetchJson<{ brand: ApiBrandItem }>("/api/admin/brands", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return {
    id: res.brand.id,
    nombre: res.brand.name,
    slug: res.brand.slug,
    logoUrl: res.brand.logoUrl || "",
    activo: res.brand.isActive,
    cantidadProductos: 0,
  };
}

export async function patchAdminBrandStatus(id: string, isActive: boolean): Promise<void> {
  await fetchJson(`/api/admin/brands/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ isActive }),
  });
}

export async function removeAdminBrand(id: string): Promise<void> {
  await fetchJson(`/api/admin/brands/${id}`, { method: "DELETE" });
}

export async function persistAdminProduct(
  data: Omit<AdminProduct, "id" | "ventas30d" | "consultas30d"> & { id?: string },
): Promise<AdminProduct> {
  const images = data.imagenes.map((url) => ({
    url,
    publicId: data.imagePublicIds?.[url] ?? null,
    alt: data.nombre.trim(),
  }));

  if (data.id) {
    const res = await fetchJson<{ product: ApiProductItem }>(`/api/admin/products/${data.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        name: data.nombre.trim(),
        barcode: data.barcode.trim() || null,
        unit: data.presentacion?.trim() || null,
        description: data.descripcion.trim() || null,
        usageInstructions: data.modoDeUso?.trim() || null,
        warnings: data.advertencias?.trim() || null,
        suitableSurfaces: data.superficiesAptas?.trim() || null,
        categoryId: data.rubroId || null,
        subCategoryId: data.subrubroId || null,
        brandId: data.marcaId || null,
        isBulk: data.esSuelto,
        trackStock: Boolean(data.controlarStock),
        isActive: data.activo,
        isFeatured: data.destacado,
        images,
      }),
    });
    return mapApiProductToAdmin(res.product);
  }

  const res = await fetchJson<{ product: ApiProductItem }>("/api/admin/products", {
    method: "POST",
    body: JSON.stringify({
      name: data.nombre.trim(),
      sku: data.sku.trim() || null,
      barcode: data.barcode.trim() || null,
      price: Number(data.precioSistema) || 0,
      unit: data.presentacion?.trim() || null,
      description: data.descripcion.trim() || null,
      usageInstructions: data.modoDeUso?.trim() || null,
      warnings: data.advertencias?.trim() || null,
      suitableSurfaces: data.superficiesAptas?.trim() || null,
      categoryId: data.rubroId || null,
      subCategoryId: data.subrubroId || null,
      brandId: data.marcaId || null,
      isBulk: data.esSuelto,
      trackStock: Boolean(data.controlarStock),
      isActive: data.activo,
      isFeatured: data.destacado,
      images,
    }),
  });
  return mapApiProductToAdmin(res.product);
}

export async function deactivateAdminProduct(id: string): Promise<void> {
  await fetchJson(`/api/admin/products/${id}`, { method: "DELETE" });
}

export async function bulkUpdateAdminProductsApi(payload: {
  productIds: string[];
  categoryId?: string | null;
  subCategoryId?: string | null;
  brandId?: string | null;
  isBulk?: boolean;
}): Promise<{
  updatedCount: number;
  applied: {
    categoryId?: string | null;
    subCategoryId?: string | null;
    brandId?: string | null;
    isBulk?: boolean;
  };
}> {
  return fetchJson("/api/admin/products/bulk", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function persistAdminDiscount(
  data: Omit<AdminDiscount, "id"> & { id?: string },
): Promise<AdminDiscount> {
  const payload = {
    name: data.nombre.trim(),
    targetType: data.aplicaA === "RUBRO" ? "CATEGORY" : "PRODUCT",
    targetId: data.targetId,
    type: data.tipo === "PRECIO_FIJO" ? "FIXED_PRICE" : "PERCENTAGE",
    value: Number(data.valor) || 0,
    startsAt: data.fechaInicio || null,
    endsAt: data.fechaFin || null,
    isActive: data.activo,
  };

  if (data.id) {
    const res = await fetchJson<{ discount: ApiPublicDiscountItem }>(
      `/api/admin/discounts/${data.id}`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      },
    );
    return mapApiDiscountToAdmin(res.discount);
  }

  const res = await fetchJson<{ discount: ApiPublicDiscountItem }>("/api/admin/discounts", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return mapApiDiscountToAdmin(res.discount);
}

export async function patchAdminDiscountStatus(id: string, isActive: boolean): Promise<void> {
  await fetchJson(`/api/admin/discounts/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ isActive }),
  });
}

export async function removeAdminDiscount(id: string): Promise<void> {
  await fetchJson(`/api/admin/discounts/${id}`, { method: "DELETE" });
}

export async function createStoreOrderApi(payload: {
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  deliveryMode: "Retiro en local" | "Envío a domicilio";
  deliveryAddress?: string;
  paymentMethod: string;
  notes?: string;
  bulkPreference?: "Consultar reemplazo" | "Quitar del pedido";
  cartDiscount?: number;
  shippingCost?: number;
  items: Array<{ productId: string; quantity: number; presentation?: string }>;
}): Promise<AdminOrder> {
  const res = await fetchJson<{ order: ApiOrderItem }>("/api/orders", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return mapApiOrderToAdmin(res.order);
}

export async function patchAdminOrderApi(
  id: string,
  patch: {
    status?: OrderStatus;
    paymentStatus?: PaymentStatus;
    internalNote?: string | null;
    items?: AdminOrderItem[];
  },
): Promise<AdminOrder> {
  const res = await fetchJson<{ order: ApiOrderItem }>(`/api/admin/orders/${id}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
  return mapApiOrderToAdmin(res.order);
}

export async function uploadImageDirectlyToCloudinary(
  file: File,
  subfolder?: string,
): Promise<{ url: string; publicId: string }> {
  const sign = await fetchJson<{
    apiKey: string;
    timestamp: number;
    folder: string;
    signature: string;
    uploadUrl: string;
  }>("/api/admin/upload-signature", {
    method: "POST",
    body: JSON.stringify(subfolder ? { subfolder } : {}),
  });

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", sign.apiKey);
  formData.append("timestamp", String(sign.timestamp));
  formData.append("folder", sign.folder);
  formData.append("signature", sign.signature);

  const uploadResponse = await fetch(sign.uploadUrl, {
    method: "POST",
    body: formData,
  });

  if (!uploadResponse.ok) {
    throw new Error("No se pudo subir la imagen");
  }

  const uploaded = (await uploadResponse.json()) as {
    secure_url?: string;
    public_id?: string;
  };

  if (!uploaded.secure_url || !uploaded.public_id) {
    throw new Error("No se pudo procesar la imagen subida");
  }

  return {
    url: uploaded.secure_url,
    publicId: uploaded.public_id,
  };
}

export interface ApiPanelUser {
  id: string;
  name: string | null;
  email: string | null;
  role: "SUPER_ADMIN" | "ADMIN" | string;
  createdAt: string;
}

export async function fetchPublicStoreConfigApi(): Promise<{
  storeConfig: Partial<AdminStoreConfig> | null;
  promoConfig: Partial<StorePromotionConfig> | null;
}> {
  return fetchJson("/api/store-config", { cache: "no-store" });
}

export async function saveAdminStoreConfigApi(
  storeConfig: AdminStoreConfig,
  promoConfig?: StorePromotionConfig,
): Promise<void> {
  await fetchJson("/api/admin/config", {
    method: "PUT",
    body: JSON.stringify({ storeConfig, promoConfig }),
  });
}

export async function fetchAdminCustomersApi(): Promise<AdminCustomer[]> {
  const res = await fetchJson<{ customers: AdminCustomer[] }>("/api/admin/customers", {
    cache: "no-store",
  });
  return Array.isArray(res.customers) ? res.customers : [];
}

export async function fetchAdminOrdersOnlyApi(): Promise<AdminOrder[]> {
  const res = await fetchJson<{ orders: ApiOrderItem[] }>("/api/admin/orders", {
    cache: "no-store",
  });
  return Array.isArray(res.orders) ? res.orders.map(mapApiOrderToAdmin) : [];
}

export interface AdminDashboardSummary {
  products: {
    total: number;
    visible: number;
    hidden: number;
    bajaApollo: number;
    ocultosManual: number;
    sinPrecio: number;
    outOfStock: number;
    sinRubro: number;
    sinFoto: number;
  };
  orders: {
    pending: number;
    recent: Array<{
      createdAt: string;
      total: number;
      items: AdminOrderItem[];
    }>;
  };
  lastSyncLog: AdminSyncLog | null;
}

export async function fetchAdminSummaryApi(): Promise<AdminDashboardSummary> {
  const res = await fetchJson<{
    products: AdminDashboardSummary["products"];
    orders: AdminDashboardSummary["orders"];
    lastSyncLog: ApiSyncLogItem | null;
  }>("/api/admin/summary", { cache: "no-store" });
  return {
    products: res.products,
    orders: res.orders,
    lastSyncLog: res.lastSyncLog ? mapApiSyncLogToAdmin(res.lastSyncLog) : null,
  };
}

export async function fetchMyOrdersApi(): Promise<AdminOrder[]> {
  const res = await fetchJson<{ orders: ApiOrderItem[] }>("/api/orders", {
    cache: "no-store",
  });
  return Array.isArray(res.orders) ? res.orders.map(mapApiOrderToAdmin) : [];
}

export interface MyAccountSummary {
  id: string;
  name: string;
  email: string;
  phone: string;
  isAdmin: boolean;
  hasPassword: boolean;
  activeOrdersCount: number;
}

export async function fetchMyAccountApi(): Promise<MyAccountSummary> {
  return fetchJson<MyAccountSummary>("/api/account", { cache: "no-store" });
}

export async function updateMyAccountApi(payload: { name: string; phone: string }): Promise<void> {
  await fetchJson("/api/account", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteMyAccountApi(payload: {
  password?: string;
  confirmationText?: string;
}): Promise<{ ok: boolean; deletedAt: string }> {
  return fetchJson("/api/account", {
    method: "DELETE",
    body: JSON.stringify(payload),
  });
}

export async function fetchPanelUsersApi(): Promise<{
  users: ApiPanelUser[];
  currentUserId: string;
  canManageUsers: boolean;
}> {
  return fetchJson("/api/admin/users", { cache: "no-store" });
}

export async function createPanelUserApi(payload: {
  name: string;
  email: string;
  role: "ADMIN" | "SUPER_ADMIN";
  password: string;
}): Promise<ApiPanelUser> {
  const res = await fetchJson<{ user: ApiPanelUser }>("/api/admin/users", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.user;
}

export async function updatePanelUserApi(
  id: string,
  payload: {
    name?: string;
    role?: "ADMIN" | "SUPER_ADMIN" | "CUSTOMER";
    password?: string;
  },
): Promise<ApiPanelUser> {
  const res = await fetchJson<{ user: ApiPanelUser }>(`/api/admin/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return res.user;
}

export async function revokePanelUserApi(id: string): Promise<void> {
  await fetchJson(`/api/admin/users/${id}`, {
    method: "DELETE",
  });
}
