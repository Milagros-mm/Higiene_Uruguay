import { prisma } from "@/backend/db/prisma";

export interface ActiveDiscountRecord {
  targetType: string;
  targetId: string;
  type: string;
  value: number;
}

const MAX_DISCOUNT_PERCENTAGE = 95;

export async function getActiveDiscounts(): Promise<ActiveDiscountRecord[]> {
  const now = new Date();
  return prisma.discount.findMany({
    where: {
      isActive: true,
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
      ],
    },
    select: {
      targetType: true,
      targetId: true,
      type: true,
      value: true,
    },
  });
}

export function applyBestDiscount(
  basePrice: number,
  productId: string,
  categoryId: string | null,
  discounts: ActiveDiscountRecord[],
): { finalPrice: number; compareAtPrice?: number; discountPercentage?: number } {
  let bestPrice = basePrice;

  for (const discount of discounts) {
    const matchesProduct = discount.targetType === "PRODUCT" && discount.targetId === productId;
    const matchesCategory =
      discount.targetType === "CATEGORY" && categoryId !== null && discount.targetId === categoryId;

    if (!matchesProduct && !matchesCategory) continue;

    let candidatePrice = basePrice;
    if (discount.type === "PERCENTAGE") {
      const pct = Math.min(Math.max(discount.value, 0), MAX_DISCOUNT_PERCENTAGE);
      candidatePrice = Math.round(basePrice * (1 - pct / 100));
    } else if (discount.type === "FIXED_PRICE") {
      candidatePrice = Math.max(0, Math.round(discount.value));
    }

    if (candidatePrice < bestPrice) {
      bestPrice = candidatePrice;
    }
  }

  if (bestPrice < basePrice && basePrice > 0) {
    return {
      finalPrice: bestPrice,
      compareAtPrice: basePrice,
      discountPercentage: Math.round(((basePrice - bestPrice) / basePrice) * 100),
    };
  }

  return { finalPrice: basePrice };
}
