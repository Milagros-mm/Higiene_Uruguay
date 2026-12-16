export const MAX_WHOLESALE_QUANTITY = 10000;

export interface WholesaleStockCheckItem {
  esSuelto: boolean;
  stock: number;
  stockSinDato?: boolean;
}

export interface WholesalePriceLineItem {
  retailUnitPrice: number;
  quantity: number;
}

/**
 * Bulk products (esSuelto) can always be requested via wholesale inquiry.
 * Standard products require positive stock with valid ERP stock data.
 */
export function isWholesaleProductAvailable(product: WholesaleStockCheckItem): boolean {
  if (product.esSuelto) {
    return true;
  }
  return product.stock > 0 && !product.stockSinDato;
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
