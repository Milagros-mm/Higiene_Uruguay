import { NextResponse } from "next/server";
import { prisma } from "@/backend/db/prisma";
import { requireAdmin } from "@/backend/auth/requireAdmin";

export const dynamic = "force-dynamic";

export async function GET() {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const [logs, totalProducts, activeOnline, erpInactive, webInactive, withoutValidStock] =
      await Promise.all([
        prisma.syncLog.findMany({
          orderBy: { createdAt: "desc" },
          take: 30,
        }),
        prisma.product.count(),
        prisma.product.count({ where: { erpActive: true, isActive: true } }),
        prisma.product.count({ where: { erpActive: false } }),
        prisma.product.count({ where: { erpActive: true, isActive: false } }),
        prisma.product.count({
          where: { erpActive: true, isBulk: false, stockWithoutValidData: true },
        }),
      ]);

    return NextResponse.json({
      logs,
      summary: {
        totalProducts,
        activeOnline,
        erpInactive,
        webInactive,
        withoutValidStock,
      },
    });
  } catch (error) {
    console.error("Error in GET /api/sync/logs:", error);
    return NextResponse.json({ error: "Error al obtener logs de sincronización" }, { status: 500 });
  }
}
