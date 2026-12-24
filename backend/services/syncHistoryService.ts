import { Prisma } from "@prisma/client";
import { prisma } from "@/backend/db/prisma";

export const MAX_SYNC_EVENTS_PER_RUN = 50;
export const SYNC_INTERRUPTION_TIMEOUT_MS = 7 * 60 * 1000; // 7 minutes without batches
export const SYNC_DETAILS_RETENTION_DAYS = 90;
export const SYNC_SUMMARY_RETENTION_DAYS = 365;
export const SYNC_SUMMARY_MAX_ROWS = 2000;

export type SyncEventType = "ERROR" | "INTERRUPTED" | "SKIPPED" | "DEACTIVATED";

export interface SyncEventDetail {
  type: SyncEventType;
  sku?: string;
  productId?: string;
  productName?: string;
  whatHappened: string;
  why: string;
  actionRequired: string;
}

const EVENT_PRIORITY: Record<SyncEventType, number> = {
  ERROR: 0,
  INTERRUPTED: 1,
  SKIPPED: 2,
  DEACTIVATED: 3,
};

/**
 * Merges existing and incoming sync events up to `MAX_SYNC_EVENTS_PER_RUN` (50),
 * keeping critical failures and interruptions ahead of informational deactivations,
 * and counts how many overflow events could not fit.
 */
export function mergeSyncEvents(
  existingRaw: unknown,
  existingSkippedCount: number,
  incoming: SyncEventDetail[],
  limit: number = MAX_SYNC_EVENTS_PER_RUN,
): { events: SyncEventDetail[]; skippedCount: number } {
  const existing: SyncEventDetail[] = Array.isArray(existingRaw)
    ? existingRaw.filter(
        (item): item is SyncEventDetail =>
          Boolean(item) &&
          typeof item === "object" &&
          typeof (item as SyncEventDetail).whatHappened === "string",
      )
    : [];

  if (incoming.length === 0) {
    return { events: existing.slice(0, limit), skippedCount: Math.max(0, existingSkippedCount) };
  }

  // Avoid duplicate identical events when a stale run is re-evaluated or retried.
  const deduped: SyncEventDetail[] = [];
  const seenKeys = new Set<string>();
  for (const ev of [...existing, ...incoming]) {
    const key = `${ev.type}|${ev.sku || ""}|${ev.productName || ""}|${ev.whatHappened}`;
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    deduped.push(ev);
  }

  deduped.sort((a, b) => EVENT_PRIORITY[a.type] - EVENT_PRIORITY[b.type]);

  if (deduped.length <= limit) {
    return {
      events: deduped,
      skippedCount: Math.max(0, existingSkippedCount),
    };
  }

  const overflow = deduped.length - limit;
  return {
    events: deduped.slice(0, limit),
    skippedCount: Math.max(0, existingSkippedCount) + overflow,
  };
}

/**
 * Marks stale IN_PROGRESS sync runs as INTERRUPTED once 7 minutes pass without new batches.
 * Preserves all already-persisted counts and appends a clear explanation event.
 */
export async function markStaleInProgressSyncLogs(now: Date = new Date()): Promise<number> {
  const cutoff = new Date(now.getTime() - SYNC_INTERRUPTION_TIMEOUT_MS);
  const staleLogs = await prisma.syncLog.findMany({
    where: {
      status: "IN_PROGRESS",
      lastBatchAt: { lt: cutoff },
    },
    select: {
      id: true,
      createdCount: true,
      updatedCount: true,
      deactivatedCount: true,
      events: true,
      skippedCount: true,
    },
  });

  if (staleLogs.length === 0) return 0;

  for (const log of staleLogs) {
    const savedTotal = log.createdCount + log.updatedCount + log.deactivatedCount;
    const interruptionEvent: SyncEventDetail = {
      type: "INTERRUPTED",
      whatHappened: "Sincronización interrumpida antes de terminar",
      why: "Pasaron más de 7 minutos sin recibir los lotes restantes (posible corte de internet, luz o PC apagada). Los lotes recibidos antes del corte sí se guardaron.",
      actionRequired:
        savedTotal > 0
          ? "No hace falta hacer nada urgente: en la próxima corrida el agente enviará lo que faltó."
          : "Verificá que la PC del local esté encendida y con internet.",
    };

    const merged = mergeSyncEvents(log.events, log.skippedCount, [interruptionEvent]);

    await prisma.syncLog.update({
      where: { id: log.id },
      data: {
        status: "INTERRUPTED",
        errorCount: { increment: 1 },
        errorMessage: "Sincronización interrumpida por falta de respuesta del agente local",
        events: merged.events as unknown as Prisma.InputJsonValue,
        skippedCount: merged.skippedCount,
        finishedAt: now,
      },
    });
  }

  return staleLogs.length;
}

/**
 * Applies the retention policy:
 * 1. Clears per-product detail lists (`events`) older than 90 days while keeping summary totals intact.
 * 2. Deletes summary rows older than 365 days and caps total rows at 2,000.
 */
export async function runSyncLogRetention(now: Date = new Date()): Promise<{
  cleanedDetailsCount: number;
  deletedOldSummariesCount: number;
  deletedOverflowSummariesCount: number;
}> {
  const detailsCutoff = new Date(now.getTime() - SYNC_DETAILS_RETENTION_DAYS * 24 * 60 * 60 * 1000);
  const summaryCutoff = new Date(now.getTime() - SYNC_SUMMARY_RETENTION_DAYS * 24 * 60 * 60 * 1000);

  const cleanedDetails = await prisma.syncLog.updateMany({
    where: {
      createdAt: { lt: detailsCutoff },
      detailsCleanedAt: null,
      events: { not: Prisma.JsonNull },
    },
    data: {
      events: Prisma.DbNull,
      detailsCleanedAt: now,
    },
  });

  const deletedOld = await prisma.syncLog.deleteMany({
    where: {
      createdAt: { lt: summaryCutoff },
    },
  });

  let deletedOverflowCount = 0;
  const overflowRows = await prisma.syncLog.findMany({
    orderBy: { createdAt: "desc" },
    skip: SYNC_SUMMARY_MAX_ROWS,
    select: { id: true },
  });

  if (overflowRows.length > 0) {
    const deletedOverflow = await prisma.syncLog.deleteMany({
      where: {
        id: { in: overflowRows.map((row) => row.id) },
      },
    });
    deletedOverflowCount = deletedOverflow.count;
  }

  return {
    cleanedDetailsCount: cleanedDetails.count,
    deletedOldSummariesCount: deletedOld.count,
    deletedOverflowSummariesCount: deletedOverflowCount,
  };
}
