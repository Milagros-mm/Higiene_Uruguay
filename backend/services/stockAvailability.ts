import { prisma } from "@/backend/db/prisma";

interface PendingOrderItemShape {
  productId?: unknown;
  id?: unknown;
  quantity?: unknown;
  cantidad?: unknown;
}

/**
 * Computes reserved quantities per productId from orders in PENDIENTE status.
 * Used for visual stock availability without mutating the source-of-truth stock from Apolo.
 */
export async function getPendingReservedStockMap(): Promise<Map<string, number>> {
  const reserved = new Map<string, number>();

  const pendingOrders = await prisma.order.findMany({
    where: { status: "PENDIENTE" },
    select: { items: true },
  });

  for (const order of pendingOrders) {
    if (!Array.isArray(order.items)) continue;

    for (const rawItem of order.items) {
      if (!rawItem || typeof rawItem !== "object") continue;
      const item = rawItem as PendingOrderItemShape;
      const productId =
        typeof item.productId === "string"
          ? item.productId
          : typeof item.id === "string"
            ? item.id
            : null;
      const qtyRaw = typeof item.quantity === "number" ? item.quantity : Number(item.cantidad ?? 0);

      if (!productId || !Number.isFinite(qtyRaw) || qtyRaw <= 0) continue;
      reserved.set(productId, (reserved.get(productId) || 0) + Math.floor(qtyRaw));
    }
  }

  return reserved;
}

export function computeVisualStock(
  erpStock: number,
  trackStock: boolean,
  pendingReserved: number,
): { availableStock: number; inStock: boolean } {
  const normalizedStock = Math.max(0, erpStock);
  if (!trackStock) {
    return { availableStock: normalizedStock, inStock: true };
  }

  const availableStock = Math.max(0, normalizedStock - Math.max(0, pendingReserved));
  return {
    availableStock,
    inStock: availableStock > 0,
  };
}
