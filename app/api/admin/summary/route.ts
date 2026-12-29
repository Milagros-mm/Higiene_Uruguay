import { NextResponse } from "next/server";
import { prisma } from "@/backend/db/prisma";
import { requireAdmin } from "@/backend/auth/requireAdmin";

export const dynamic = "force-dynamic";

const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

/**
 * Lightweight dashboard summary for /admin so the overview page renders immediately
 * without waiting for the full 1,300-product catalog download.
 */
export async function GET() {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const since90d = new Date(Date.now() - NINETY_DAYS_MS);

    const [
      totalProducts,
      visibleProducts,
      bajaApollo,
      ocultosManual,
      sinPrecio,
      outOfStockProducts,
      sinRubro,
      sinFoto,
      pendingOrders,
      recentOrders,
      lastSyncLog,
    ] = await Promise.all([
      prisma.product.count(),
      prisma.product.count({ where: { erpActive: true, isActive: true, price: { gt: 0 } } }),
      prisma.product.count({ where: { erpActive: false } }),
      prisma.product.count({ where: { erpActive: true, isActive: false } }),
      prisma.product.count({ where: { erpActive: true, isActive: true, price: { lte: 0 } } }),
      prisma.product.count({
        where: {
          erpActive: true,
          isActive: true,
          stock: { lte: 0 },
        },
      }),
      prisma.product.count({ where: { erpActive: true, isActive: true, categoryId: null } }),
      prisma.product.count({
        where: {
          erpActive: true,
          isActive: true,
          imageUrl: null,
          images: { none: {} },
        },
      }),
      prisma.order.count({ where: { status: { in: ["PENDIENTE", "Pendiente"] } } }),
      prisma.order.findMany({
        where: { createdAt: { gte: since90d }, status: { not: "Cancelado" } },
        select: { createdAt: true, total: true, items: true },
      }),
      prisma.syncLog.findFirst({ orderBy: { createdAt: "desc" } }),
    ]);

    return NextResponse.json({
      products: {
        total: totalProducts,
        visible: visibleProducts,
        hidden: Math.max(0, totalProducts - visibleProducts),
        bajaApollo,
        ocultosManual,
        sinPrecio,
        outOfStock: outOfStockProducts,
        sinRubro,
        sinFoto,
      },
      orders: {
        pending: pendingOrders,
        recent: recentOrders.map((o) => ({
          createdAt: o.createdAt.toISOString(),
          total: o.total,
          items: Array.isArray(o.items) ? o.items : [],
        })),
      },
      lastSyncLog,
    });
  } catch (error) {
    console.error("Error in GET /api/admin/summary:", error);
    return NextResponse.json({ error: "Error al cargar el resumen del panel" }, { status: 500 });
  }
}
