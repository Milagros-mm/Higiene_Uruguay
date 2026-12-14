import type { CartItem } from "@/types";

export interface CartTotalsBreakdown {
  grossSubtotal: number;
  productDiscountTotal: number;
  netSubtotal: number;
  promoDiscount: number;
  transferDiscount: number;
  shippingCost: number;
  finalTotal: number;
}

export interface CatalogPriceSnapshot {
  id: string;
  slug?: string;
  name?: string;
  price: number;
  originalPrice?: number;
  images?: string[];
  bulkPresentation?: string;
}

/**
 * Single source of truth for calculating percentage discount badges across Home, Catalog, Detail and Cart.
 */
export function calculateDiscountPercentage(
  originalPrice?: number,
  finalPrice?: number,
): number | undefined {
  if (
    typeof originalPrice !== "number" ||
    typeof finalPrice !== "number" ||
    originalPrice <= 0 ||
    finalPrice >= originalPrice
  ) {
    return undefined;
  }

  return Math.round(((originalPrice - finalPrice) / originalPrice) * 100);
}

/**
 * Computes cart totals so that every displayed line adds up cleanly:
 * grossSubtotal - productDiscountTotal === netSubtotal
 * max(0, netSubtotal - promoDiscount - transferDiscount) + shippingCost === finalTotal
 */
export function computeCartTotals(
  items: Pick<CartItem, "price" | "quantity" | "totalPrice" | "product">[],
  options: {
    promoDiscount?: number;
    transferDiscount?: number;
    shippingCost?: number;
  } = {},
): CartTotalsBreakdown {
  const promoDiscount = Math.max(0, Math.round(options.promoDiscount ?? 0));
  const transferDiscount = Math.max(0, Math.round(options.transferDiscount ?? 0));
  const shippingCost = Math.max(0, Math.round(options.shippingCost ?? 0));

  let grossSubtotal = 0;
  let productDiscountTotal = 0;
  let netSubtotal = 0;

  for (const item of items) {
    const qty = Math.max(0, item.quantity);
    const unitPrice = Math.max(0, Math.round(item.price));
    const lineNet = unitPrice * qty;
    const rawOriginal = item.product.originalPrice;
    const hasValidOriginal = typeof rawOriginal === "number" && rawOriginal > unitPrice;
    const unitGross = hasValidOriginal ? Math.round(rawOriginal) : unitPrice;
    const lineGross = unitGross * qty;

    netSubtotal += lineNet;
    grossSubtotal += lineGross;
    productDiscountTotal += lineGross - lineNet;
  }

  const subtotalAfterDiscounts = Math.max(0, netSubtotal - promoDiscount - transferDiscount);
  const finalTotal = subtotalAfterDiscounts + shippingCost;

  return {
    grossSubtotal,
    productDiscountTotal,
    netSubtotal,
    promoDiscount,
    transferDiscount,
    shippingCost,
    finalTotal,
  };
}

/**
 * Reconciles persisted cart items from localStorage against the latest catalog prices,
 * presentations, and sanitized images so stale prices/thumbnails never linger.
 */
export function reconcileCartItems(
  items: CartItem[],
  catalogProducts: CatalogPriceSnapshot[],
  sanitizeImage: (url?: string | null) => string | null,
  fallbackImage: string,
): CartItem[] {
  if (items.length === 0) return items;

  const byId = new Map<string, CatalogPriceSnapshot>();
  const bySlug = new Map<string, CatalogPriceSnapshot>();

  for (const prod of catalogProducts) {
    byId.set(prod.id, prod);
    if (prod.slug) {
      bySlug.set(prod.slug.toLowerCase(), prod);
    }
  }

  return items.map((item) => {
    const latest =
      byId.get(item.product.id) ||
      (item.product.slug ? bySlug.get(item.product.slug.toLowerCase()) : undefined);

    const rawImages = latest?.images?.length ? latest.images : item.product.images || [];
    const safeImages = rawImages
      .map((img) => sanitizeImage(img))
      .filter((img): img is string => Boolean(img));
    const finalImages = safeImages.length > 0 ? safeImages : [fallbackImage];

    const unitPrice = latest ? Math.round(latest.price) : Math.round(item.price);
    const originalPrice = latest
      ? latest.originalPrice && latest.originalPrice > unitPrice
        ? Math.round(latest.originalPrice)
        : undefined
      : item.product.originalPrice && item.product.originalPrice > unitPrice
        ? Math.round(item.product.originalPrice)
        : undefined;

    const presentation = latest?.bulkPresentation || item.product.bulkPresentation;
    const selectedUnit =
      item.selectedUnit && item.selectedUnit !== "Unidad"
        ? item.selectedUnit
        : presentation || item.selectedUnit || "Unidad";

    return {
      ...item,
      price: unitPrice,
      totalPrice: unitPrice * item.quantity,
      selectedUnit,
      product: {
        ...item.product,
        name: latest?.name || item.product.name,
        price: unitPrice,
        originalPrice,
        bulkPresentation: presentation,
        images: finalImages,
      },
    };
  });
}
