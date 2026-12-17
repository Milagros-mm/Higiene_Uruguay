export const MAX_WHOLESALE_QUANTITY = 10000;

export interface WholesaleStockCheckItem {
  esSuelto: boolean;
  controlarStock?: boolean;
  stock: number;
  stockSinDato?: boolean;
}

export interface WholesalePriceLineItem {
  retailUnitPrice: number;
  quantity: number;
}

export interface WholesaleWhatsAppLineItem {
  name: string;
  presentation?: string;
  quantity: number;
  isBulk: boolean;
  hasImmediateStock?: boolean;
}

/**
 * Returns true when a product tracks physical inventory (standard products, or bulk products
 * explicitly configured to use shelf stock from Apolo).
 */
export function tracksProductStock(product: {
  esSuelto: boolean;
  controlarStock?: boolean;
}): boolean {
  return !product.esSuelto || Boolean(product.controlarStock);
}

/**
 * Returns true when a wholesale item has immediate shelf stock (or is an untracked bulk item).
 */
export function hasWholesaleImmediateStock(product: WholesaleStockCheckItem): boolean {
  if (!tracksProductStock(product)) {
    return true;
  }
  return product.stock > 0 && !product.stockSinDato;
}

/**
 * Formats a wholesale inquiry item for the WhatsApp message.
 */
export function formatWholesaleWhatsAppLine(item: WholesaleWhatsAppLineItem): string {
  const pres = item.presentation ? ` (${item.presentation})` : "";
  const statusTag = item.isBulk
    ? " [Suelto: confirmar disponibilidad]"
    : item.hasImmediateStock === false
      ? " [Sin stock inmediato: consultar disponibilidad]"
      : "";
  return `• *${item.quantity}x* ${item.name}${pres}${statusTag}`;
}

/**
 * Normalizes a manual wholesale quantity into [1, MAX_WHOLESALE_QUANTITY].
 */
export function normalizeWholesaleQuantity(rawQuantity: number): number {
  if (!Number.isFinite(rawQuantity)) return 1;
  return Math.min(MAX_WHOLESALE_QUANTITY, Math.max(1, Math.floor(rawQuantity)));
}

/**
 * Computes the estimated retail list total as an upper-bound reference for the customer.
 */
export function computeWholesaleRetailReferenceTotal(items: WholesalePriceLineItem[]): number {
  return items.reduce((acc, item) => {
    const unit =
      Number.isFinite(item.retailUnitPrice) && item.retailUnitPrice > 0 ? item.retailUnitPrice : 0;
    const qty = Number.isFinite(item.quantity) && item.quantity > 0 ? Math.floor(item.quantity) : 0;
    return acc + Math.round(unit * qty);
  }, 0);
}
