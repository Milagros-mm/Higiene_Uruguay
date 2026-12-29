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
 * All products (including bulk/loose items) track stock uniformly.
 * `isBulk` is kept solely as an informative label for customers.
 */
export function tracksProductStock(product: {
  esSuelto: boolean;
  controlarStock?: boolean;
}): boolean {
  void product;
  return true;
}

/**
 * Returns true when a wholesale item has immediate shelf stock.
 */
export function hasWholesaleImmediateStock(product: WholesaleStockCheckItem): boolean {
  return product.stock > 0 && !product.stockSinDato;
}

/**
 * Formats a wholesale inquiry item for the WhatsApp message.
 */
export function formatWholesaleWhatsAppLine(item: WholesaleWhatsAppLineItem): string {
  const pres = item.presentation ? ` (${item.presentation})` : "";
  const bulkTag = item.isBulk ? " [Suelto]" : "";
  const statusTag =
    item.hasImmediateStock === false ? " [Sin stock inmediato: consultar disponibilidad]" : "";
  return `• *${item.quantity}x* ${item.name}${pres}${bulkTag}${statusTag}`;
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

export interface StoredWholesaleListItem {
  productId: string;
  name: string;
  presentation: string;
  image: string;
  isBulk: boolean;
  hasImmediateStock?: boolean;
  retailUnitPrice?: number;
  quantity: number;
}

const WHOLESALE_STORAGE_KEY = "higiene_uruguay_wholesale_list";
export const WHOLESALE_LIST_UPDATED_EVENT = "wholesale-list-updated";

export function readStoredWholesaleList(): StoredWholesaleListItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(WHOLESALE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addItemToStoredWholesaleList(
  incoming: Omit<StoredWholesaleListItem, "quantity">,
  increment = 1,
): StoredWholesaleListItem[] {
  const current = readStoredWholesaleList();
  const exists = current.find((item) => item.productId === incoming.productId);
  const next = exists
    ? current.map((item) =>
        item.productId === incoming.productId
          ? {
              ...item,
              ...incoming,
              quantity: normalizeWholesaleQuantity(item.quantity + increment),
            }
          : item,
      )
    : [...current, { ...incoming, quantity: normalizeWholesaleQuantity(increment) }];

  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(WHOLESALE_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(WHOLESALE_LIST_UPDATED_EVENT));
    } catch {
      // ignore storage errors
    }
  }
  return next;
}
