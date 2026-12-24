import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/backend/db/prisma";
import { requireAdmin } from "@/backend/auth/requireAdmin";
import { markStaleInProgressSyncLogs } from "@/backend/services/syncHistoryService";

export const dynamic = "force-dynamic";

const DEFAULT_LOGS_LIMIT = 20;
const MAX_LOGS_LIMIT = 100;

export async function GET(request: NextRequest) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    // Ensure any run silent for more than 7 minutes is flagged as INTERRUPTED before listing.
    await markStaleInProgressSyncLogs().catch(() => 0);

    const { searchParams } = new URL(request.url);
    const limitRaw = Number(searchParams.get("limit") || String(DEFAULT_LOGS_LIMIT));
    const offsetRaw = Number(searchParams.get("offset") || "0");
    const limit = Number.isFinite(limitRaw)
      ? Math.min(MAX_LOGS_LIMIT, Math.max(1, Math.floor(limitRaw)))
      : DEFAULT_LOGS_LIMIT;
    const offset = Number.isFinite(offsetRaw) ? Math.max(0, Math.floor(offsetRaw)) : 0;

    const [
      logs,
      totalLogs,
      totalProducts,
      activeOnline,
      erpInactive,
      webInactive,
      withoutValidStock,
    ] = await Promise.all([
      prisma.syncLog.findMany({
        orderBy: { createdAt: "desc" },
        skip: offset,
        take: limit,
      }),
      prisma.syncLog.count(),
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
      totalLogs,
      hasMore: offset + logs.length < totalLogs,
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
