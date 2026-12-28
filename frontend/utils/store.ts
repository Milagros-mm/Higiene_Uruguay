export const STORE = {
  name: "Higiene Uruguay",
  address: "14 de Julio 14, Concepción del Uruguay, Entre Ríos",
  postalCode: "E3260JIB",
  phoneDisplay: "03442 33-4343",
  phoneTel: "+543442334343",
  whatsapp: "5493442334343",
  instagram: "higieneuruguay",
  instagramUrl: "https://instagram.com/higieneuruguay",
  mapsUrl: "https://maps.app.goo.gl/CKugiZ3vtFDUKaSU9",
  hours: {
    weekdays: "Lun a Vie: 8:30 a 12:30 · 16:00 a 20:00",
    saturday: "Sáb: 9:00 a 12:30 · 17:00 a 20:00",
    sunday: "Dom: cerrado",
  },
  freeShippingThreshold: 25000,
  city: "Concepción del Uruguay",
};

export const money = (n: number) =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(n);

/**
 * Normaliza y divide horarios configurados con "|" o saltos de línea en bloques claros por día
 * con formato uniforme (ej. "Lun a Vie: 8:30 a 12:30 · 16:00 a 20:00").
 */
export function formatHoursLines(raw?: string | null): string[] {
  if (!raw || !raw.trim()) {
    return [STORE.hours.weekdays, STORE.hours.saturday];
  }
  return raw
    .split(/\||\n/)
    .map((part) =>
      part
        .trim()
        .replace(/(\d{1,2}:\d{2})\s*[–—-]\s*(\d{1,2}:\d{2})/g, "$1 a $2")
        .replace(/(\d{1,2}:\d{2})\s+y\s+(\d{1,2}:\d{2})/gi, "$1 · $2")
        .replace(/\s+hs\.?$/i, "")
        .trim(),
    )
    .filter(Boolean);
}

/**
 * Calcula el precio con descuento por transferencia bancaria.
 * Criterio de redondeo único para toda la tienda: peso entero más cercano (Math.round).
 */
export function calculateTransferPrice(price: number, discountPercent?: number | null): number {
  if (!discountPercent || discountPercent <= 0 || discountPercent >= 100) {
    return Math.round(price);
  }
  return Math.round(price * (1 - discountPercent / 100));
}

export interface ProductViewEvent {
  productId: string;
  timestamp: string;
}

export const PRODUCT_VIEWS_STORAGE_KEY = "higiene_uruguay_product_views";

export function getStoredProductViews(): ProductViewEvent[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(PRODUCT_VIEWS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveStoredProductViews(views: ProductViewEvent[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PRODUCT_VIEWS_STORAGE_KEY, JSON.stringify(views));
    window.dispatchEvent(new Event("product-views-updated"));
  } catch (e) {
    console.error("Error guardando vistas de productos", e);
  }
}

export function recordProductView(productId: string): void {
  if (typeof window === "undefined" || !productId) return;
  const current = getStoredProductViews();
  const next: ProductViewEvent[] = [
    ...current,
    { productId, timestamp: new Date().toISOString() },
  ].slice(-2000);
  saveStoredProductViews(next);
}

export function countProductViewsInPeriod(
  views: ProductViewEvent[],
  productId: string,
  days: number,
): number {
  const cutoffMs = Date.now() - days * 24 * 60 * 60 * 1000;
  let count = 0;
  for (const v of views) {
    if (v.productId !== productId) continue;
    const ts = Date.parse(v.timestamp);
    if (!Number.isNaN(ts) && ts >= cutoffMs) {
      count += 1;
    }
  }
  return count;
}

import type { CartItem, CheckoutFormData } from "@/types";

export interface StorePromotionConfig {
  thresholdAmount: number; // Monto para acceder al beneficio (ej: 25000)
  discountPercent: number; // Porcentaje de descuento (ej: 10)
  benefitTitle: string; // Título promocional
  isActive: boolean; // Si está activa la promo
  bannerText: string; // Texto mostrado en barra/carrito
  stackWithProductDiscounts?: boolean; // false = no acumula sobre ítems con descuento vigente (Opción A)
}

export const DEFAULT_PROMOTION_CONFIG: StorePromotionConfig = {
  thresholdAmount: 25000,
  discountPercent: 10,
  benefitTitle: "10% OFF en el total de tu compra",
  isActive: true,
  bannerText: "¡Superando los $25.000 obtenés un 10% de DESCUENTO automático!",
  stackWithProductDiscounts: false,
};

export const PROMO_STORAGE_KEY = "higiene_uruguay_promo_config";

export function getStoredPromotionConfig(): StorePromotionConfig {
  if (typeof window === "undefined") return DEFAULT_PROMOTION_CONFIG;
  try {
    const raw = localStorage.getItem(PROMO_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error("Error leyendo config promocional", e);
  }
  return DEFAULT_PROMOTION_CONFIG;
}

export function saveStoredPromotionConfig(config: StorePromotionConfig): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PROMO_STORAGE_KEY, JSON.stringify(config));
    window.dispatchEvent(new Event("promo-config-updated"));
  } catch (e) {
    console.error("Error guardando config promocional", e);
  }
}

export interface CouponItem {
  code: string;
  type: "PERCENT" | "FIXED";
  value: number;
  description: string;
}

export const VALID_COUPONS: Record<string, CouponItem> = {
  HIGIENE10: { code: "HIGIENE10", type: "PERCENT", value: 10, description: "10% OFF adicional" },
  PROMO15: { code: "PROMO15", type: "PERCENT", value: 15, description: "15% OFF especial" },
  BIENVENIDA: {
    code: "BIENVENIDA",
    type: "FIXED",
    value: 2000,
    description: "$2.000 de descuento",
  },
};

export const GUEST_CHECKOUT_STORAGE_KEY = "higiene_uruguay_guest_checkout";
export const WHOLESALE_LIST_STORAGE_KEY = "higiene_uruguay_wholesale_list";

const MAX_WHATSAPP_ENCODED_LENGTH = 1800;

export function buildWhatsAppOrderMessage(
  data: CheckoutFormData,
  items: CartItem[],
  subtotal: number,
  compact = false,
): string {
  const orderHeader = data.orderNumber
    ? `🛒 *PEDIDO #${data.orderNumber} - HIGIENE URUGUAY*`
    : `🛒 *NUEVO PEDIDO - HIGIENE URUGUAY*`;

  const lines: string[] = [
    orderHeader,
    `----------------------------------------`,
    `👤 *Cliente:* ${data.customerName.trim()}`,
    `📱 *Teléfono:* ${data.phone.trim()}`,
  ];

  if (data.deliveryType === "PICKUP") {
    lines.push(`🏪 *Entrega:* Retiro en el local (${data.storeAddress || STORE.address})`);
    if (data.pickupTimeSlot) {
      lines.push(`⏰ *Franja estimada:* ${data.pickupTimeSlot}`);
    }
  } else {
    lines.push(`🚚 *Entrega:* Envío / cadete a coordinar por WhatsApp`);
    if (data.address?.trim()) {
      lines.push(
        `📍 *Dirección:* ${data.address.trim()}${data.cornerStreet ? ` (${data.cornerStreet.trim()})` : ""}`,
      );
    }
  }

  const paymentLabel =
    data.paymentMethodLabel ||
    (data.paymentMethod === "TRANSFERENCIA" ? "Transferencia bancaria" : "Efectivo");
  lines.push(`💳 *Medio de pago:* ${paymentLabel}`);
  lines.push(`----------------------------------------`);
  lines.push(`📦 *PRODUCTOS (${items.length}):*`);

  if (compact) {
    items.forEach((item) => {
      const bulkTag = item.product.isBulk ? " [Suelto]" : "";
      lines.push(`• ${item.quantity}x ${item.product.name}${bulkTag} (${money(item.totalPrice)})`);
    });
    if (data.orderNumber) {
      lines.push(`_(Detalle completo registrado en Pedido #${data.orderNumber})_`);
    }
  } else {
    items.forEach((item) => {
      const unitText = item.selectedUnit ? ` (${item.selectedUnit})` : "";
      const bulkTag = item.product.isBulk ? " [Suelto: confirmar disponibilidad]" : "";
      lines.push(
        `• *${item.quantity}x* ${item.product.name}${unitText}${bulkTag} — ${money(item.totalPrice)}`,
      );
    });
  }

  lines.push(`----------------------------------------`);
  lines.push(`Subtotal: ${money(subtotal)}`);

  if (data.productDiscountTotal && data.productDiscountTotal > 0) {
    lines.push(`🏷️ *Descuento en productos:* -${money(data.productDiscountTotal)}`);
  }

  if (data.spendDiscount && data.spendDiscount > 0) {
    lines.push(`🎁 *Promoción del carrito:* -${money(data.spendDiscount)}`);
  }

  if (data.transferDiscount && data.transferDiscount > 0) {
    lines.push(
      `🏦 *Descuento por transferencia${data.transferDiscountPercent ? ` (${data.transferDiscountPercent}%)` : ""}:* -${money(data.transferDiscount)}`,
    );
  }

  if (data.couponDiscount && data.couponDiscount > 0) {
    lines.push(`🏷️ *Cupón (${data.couponCode}):* -${money(data.couponDiscount)}`);
  }

  if (data.deliveryType !== "PICKUP") {
    const shippingText =
      data.shippingCost && data.shippingCost > 0
        ? money(data.shippingCost)
        : "A coordinar por WhatsApp";
    lines.push(`🚚 *Envío:* ${shippingText}`);
  }

  const final = data.finalTotal !== undefined ? data.finalTotal : subtotal;
  lines.push(`💰 *TOTAL: ${money(final)}*`);

  const hasInquiry = items.some((item) => item.product.requiresStockInquiry || item.product.isBulk);
  if (hasInquiry) {
    lines.push(`⚠️ *Sueltos:* Sujeto a disponibilidad en el local.`);
    if (data.bulkPreference) {
      lines.push(`🔁 *Si falta stock de un suelto:* ${data.bulkPreference}`);
    }
  }

  if (data.notes && data.notes.trim()) {
    lines.push(`📝 *Notas:* ${data.notes.trim()}`);
  }

  return lines.join("\n");
}

export function getWhatsAppOrderUrl(
  data: CheckoutFormData,
  items: CartItem[],
  subtotal: number,
): string {
  const phone = (data.whatsappNumber || STORE.whatsapp).replace(/\D/g, "");
  let text = buildWhatsAppOrderMessage(data, items, subtotal, false);
  let encoded = encodeURIComponent(text);

  if (encoded.length > MAX_WHATSAPP_ENCODED_LENGTH) {
    text = buildWhatsAppOrderMessage(data, items, subtotal, true);
    encoded = encodeURIComponent(text);
  }

  return `https://wa.me/${phone}?text=${encoded}`;
}
