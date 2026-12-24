import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/backend/db/prisma";
import { verifySyncRequest } from "@/backend/auth/verifySyncKey";
import { toSlug } from "@/backend/services/slugUtils";
import {
  markStaleInProgressSyncLogs,
  mergeSyncEvents,
  runSyncLogRetention,
  type SyncEventDetail,
} from "@/backend/services/syncHistoryService";

export const dynamic = "force-dynamic";

const MAX_BATCH_SIZE = 200;
const UPDATE_CONCURRENCY = 20;

const syncProductItemSchema = z.object({
  sku: z.string().trim().min(1).max(40),
  erpName: z.string().trim().min(1).max(200),
  formattedName: z.string().trim().min(1).max(200),
  price: z.number().min(0),
  stock: z.number().int().min(0),
  stockWithoutValidData: z.boolean(),
  barcode: z.string().trim().max(40).nullable().optional(),
  erpRubroCode: z.string().trim().max(20).nullable().optional(),
  erpSubrubroCode: z.string().trim().max(20).nullable().optional(),
  erpBrandCode: z.string().trim().max(20).nullable().optional(),
  erpActive: z.boolean(),
});

const skippedItemSchema = z.object({
  sku: z.string().trim().max(40).optional(),
  productName: z.string().trim().max(200).optional(),
  reason: z.string().trim().min(1).max(300),
});

const syncPayloadSchema = z.object({
  runId: z.string().trim().min(1).max(120).optional(),
  batchIndex: z.number().int().min(0).optional(),
  totalBatches: z.number().int().min(1).optional(),
  products: z.array(syncProductItemSchema).max(MAX_BATCH_SIZE).default([]),
  deletedSkus: z.array(z.string().trim().min(1).max(40)).max(2000).optional(),
  skippedItems: z.array(skippedItemSchema).max(200).optional(),
  trigger: z.enum(["AUTO", "CLI"]).optional().default("AUTO"),
  isFinalBatch: z.boolean().optional().default(true),
  aborted: z.boolean().optional().default(false),
  abortReason: z.string().trim().max(400).optional(),
  stats: z
    .object({
      totalRead: z.number().int().min(0),
      totalCreatedSoFar: z.number().int().min(0).default(0),
      totalUpdatedSoFar: z.number().int().min(0).default(0),
      totalDeactivatedSoFar: z.number().int().min(0).default(0),
      durationMs: z.number().int().min(0).default(0),
    })
    .optional(),
});

function buildUniqueProductSlug(formattedName: string, sku: string): string {
  const cleanName = toSlug(formattedName) || "producto";
  const cleanSku = toSlug(sku) || sku.toLowerCase();
  return `${cleanName}-${cleanSku}`;
}

export async function POST(request: NextRequest) {
  const authError = verifySyncRequest(request);
  if (authError) return authError;

  const startedAt = Date.now();
  const now = new Date();

  try {
    const rawBody = await request.json().catch(() => null);
    const parsed = syncPayloadSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Payload de sincronización inválido",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const {
      runId,
      products,
      deletedSkus = [],
      skippedItems = [],
      trigger,
      isFinalBatch,
      aborted,
      abortReason,
      stats,
    } = parsed.data;

    // Close any unrelated stale runs before processing this batch.
    await markStaleInProgressSyncLogs(now).catch(() => 0);

    let createdCount = 0;
    let updatedCount = 0;
    let deactivatedCount = 0;
    let errorCount = 0;
    const batchEvents: SyncEventDetail[] = [];

    for (const skipped of skippedItems) {
      errorCount += 1;
      batchEvents.push({
        type: "SKIPPED",
        sku: skipped.sku || undefined,
        productName: skipped.productName || skipped.sku || "Producto sin identificar",
        whatHappened: "No se pudo sincronizar el artículo",
        why: skipped.reason,
        actionRequired: "Revisá el artículo en Apollo (que tenga código y nombre cargados).",
      });
    }

    if (aborted) {
      errorCount += 1;
      batchEvents.push({
        type: "INTERRUPTED",
        whatHappened: "Sincronización interrumpida por error de conexión o envío",
        why:
          abortReason || "El agente local no pudo enviar uno de los lotes después de reintentar.",
        actionRequired:
          "Los lotes previos ya quedaron guardados. En la próxima corrida el agente enviará lo pendiente.",
      });
    }

    if (products.length > 0) {
      const skus = products.map((p) => p.sku);
      const existingRecords = await prisma.product.findMany({
        where: { sku: { in: skus } },
        select: {
          id: true,
          sku: true,
          name: true,
          isNameEdited: true,
          erpActive: true,
        },
      });

      const existingBySku = new Map(
        existingRecords
          .filter((record): record is typeof record & { sku: string } => Boolean(record.sku))
          .map((record) => [record.sku, record]),
      );

      const toCreate = [];
      const toUpdate: Array<{
        id: string;
        sku: string;
        currentName: string;
        isNameEdited: boolean;
        wasErpActive: boolean;
        item: z.infer<typeof syncProductItemSchema>;
      }> = [];

      for (const item of products) {
        const existing = existingBySku.get(item.sku);
        if (!existing) {
          toCreate.push({
            sku: item.sku,
            name: item.formattedName,
            erpName: item.erpName,
            isNameEdited: false,
            slug: buildUniqueProductSlug(item.formattedName, item.sku),
            price: item.price,
            stock: item.stock,
            stockWithoutValidData: item.stockWithoutValidData,
            barcode: item.barcode || null,
            erpRubroCode: item.erpRubroCode || null,
            erpSubrubroCode: item.erpSubrubroCode || null,
            erpBrandCode: item.erpBrandCode || null,
            erpActive: item.erpActive,
            isActive: true,
            trackStock: false,
            isBulk: false,
            lastSyncedAt: now,
          });
        } else {
          toUpdate.push({
            id: existing.id,
            sku: existing.sku,
            currentName: existing.name,
            isNameEdited: existing.isNameEdited,
            wasErpActive: existing.erpActive,
            item,
          });
        }
      }

      if (toCreate.length > 0) {
        const result = await prisma.product.createMany({
          data: toCreate,
          skipDuplicates: true,
        });
        createdCount += result.count;
      }

      for (let i = 0; i < toUpdate.length; i += UPDATE_CONCURRENCY) {
        const chunk = toUpdate.slice(i, i + UPDATE_CONCURRENCY);
        await Promise.all(
          chunk.map(async ({ id, sku, currentName, isNameEdited, wasErpActive, item }) => {
            try {
              // Respect data sovereignty: never overwrite web-owned fields.
              await prisma.product.update({
                where: { id },
                data: {
                  erpName: item.erpName,
                  ...(isNameEdited ? {} : { name: item.formattedName }),
                  price: item.price,
                  stock: item.stock,
                  stockWithoutValidData: item.stockWithoutValidData,
                  barcode: item.barcode || null,
                  erpRubroCode: item.erpRubroCode || null,
                  erpSubrubroCode: item.erpSubrubroCode || null,
                  erpBrandCode: item.erpBrandCode || null,
                  erpActive: item.erpActive,
                  lastSyncedAt: now,
                },
              });
              updatedCount += 1;

              if (wasErpActive && !item.erpActive) {
                deactivatedCount += 1;
                batchEvents.push({
                  type: "DEACTIVATED",
                  sku,
                  productId: id,
                  productName: isNameEdited ? currentName : item.formattedName,
                  whatHappened: "Producto desactivado en la tienda",
                  why: "En Apollo quedó marcado como desactivado o no habilitado para la venta.",
                  actionRequired:
                    "Solo informativo. Si fue un error, volvé a habilitarlo en Apollo.",
                });
              }
            } catch (err) {
              errorCount += 1;
              batchEvents.push({
                type: "ERROR",
                sku,
                productId: id,
                productName: isNameEdited ? currentName : item.formattedName,
                whatHappened: "No se pudo actualizar el producto",
                why:
                  err instanceof Error && err.message
                    ? "Ocurrió un error al guardar los cambios en la base de datos."
                    : "Error inesperado al guardar el artículo.",
                actionRequired: "Revisá el artículo en el panel o esperá la próxima corrida.",
              });
            }
          }),
        );
      }
    }

    if (deletedSkus.length > 0) {
      const affectedDeleted = await prisma.product.findMany({
        where: {
          sku: { in: deletedSkus },
          erpActive: true,
        },
        select: { id: true, sku: true, name: true },
      });

      if (affectedDeleted.length > 0) {
        const deletedResult = await prisma.product.updateMany({
          where: {
            id: { in: affectedDeleted.map((p) => p.id) },
          },
          data: {
            erpActive: false,
            lastSyncedAt: now,
          },
        });
        deactivatedCount += deletedResult.count;

        for (const prod of affectedDeleted) {
          batchEvents.push({
            type: "DEACTIVATED",
            sku: prod.sku || undefined,
            productId: prod.id,
            productName: prod.name,
            whatHappened: "Producto dado de baja en la tienda",
            why: "El código ya no existe en el archivo/tabla de artículos de Apollo.",
            actionRequired:
              "Solo informativo. Si se eliminó por error, volvé a darlo de alta en Apollo.",
          });
        }
      }
    }

    // Persist or resume the SyncLog run.
    if (runId) {
      const existingRun = await prisma.syncLog.findUnique({
        where: { runId },
      });

      if (!existingRun) {
        const merged = mergeSyncEvents([], 0, batchEvents);
        const status = aborted
          ? "INTERRUPTED"
          : isFinalBatch
            ? errorCount > 0
              ? "PARTIAL"
              : "SUCCESS"
            : "IN_PROGRESS";

        await prisma.syncLog.create({
          data: {
            runId,
            trigger,
            status,
            totalRead: stats?.totalRead ?? products.length,
            createdCount,
            updatedCount,
            deactivatedCount,
            errorCount,
            skippedCount: merged.skippedCount,
            durationMs: stats?.durationMs ?? Date.now() - startedAt,
            errorMessage: aborted
              ? abortReason || "Sincronización interrumpida por error de conexión"
              : null,
            events:
              merged.events.length > 0
                ? (merged.events as unknown as Prisma.InputJsonValue)
                : Prisma.DbNull,
            lastBatchAt: now,
            finishedAt: isFinalBatch || aborted ? now : null,
          },
        });
      } else {
        // If a late batch arrives for an INTERRUPTED run, strip stale interruption alert if it resumes cleanly.
        const wasInterrupted = existingRun.status === "INTERRUPTED";
        const baseEvents =
          wasInterrupted && !aborted && Array.isArray(existingRun.events)
            ? existingRun.events.filter(
                (ev) =>
                  !(
                    ev &&
                    typeof ev === "object" &&
                    (ev as { type?: string }).type === "INTERRUPTED"
                  ),
              )
            : existingRun.events;
        const baseErrorCount =
          wasInterrupted && !aborted
            ? Math.max(0, existingRun.errorCount - 1)
            : existingRun.errorCount;

        const nextErrorCount = baseErrorCount + errorCount;
        const merged = mergeSyncEvents(baseEvents, existingRun.skippedCount, batchEvents);

        const nextStatus = aborted
          ? "INTERRUPTED"
          : isFinalBatch
            ? nextErrorCount > 0
              ? "PARTIAL"
              : "SUCCESS"
            : "IN_PROGRESS";

        await prisma.syncLog.update({
          where: { id: existingRun.id },
          data: {
            status: nextStatus,
            totalRead: stats?.totalRead ?? Math.max(existingRun.totalRead, products.length),
            createdCount: existingRun.createdCount + createdCount,
            updatedCount: existingRun.updatedCount + updatedCount,
            deactivatedCount: existingRun.deactivatedCount + deactivatedCount,
            errorCount: nextErrorCount,
            skippedCount: merged.skippedCount,
            durationMs: stats?.durationMs ?? existingRun.durationMs + (Date.now() - startedAt),
            errorMessage: aborted
              ? abortReason || "Sincronización interrumpida por error de conexión"
              : nextErrorCount > 0
                ? existingRun.errorMessage
                : null,
            events:
              merged.events.length > 0
                ? (merged.events as unknown as Prisma.InputJsonValue)
                : Prisma.DbNull,
            lastBatchAt: now,
            finishedAt: isFinalBatch || aborted ? now : null,
          },
        });
      }
    } else if (isFinalBatch || aborted) {
      // Backwards-compatible fallback for older agents without runId
      const merged = mergeSyncEvents([], 0, batchEvents);
      await prisma.syncLog.create({
        data: {
          trigger,
          status: aborted ? "INTERRUPTED" : errorCount > 0 ? "PARTIAL" : "SUCCESS",
          totalRead: stats?.totalRead ?? products.length,
          createdCount: (stats?.totalCreatedSoFar ?? 0) + createdCount,
          updatedCount: (stats?.totalUpdatedSoFar ?? 0) + updatedCount,
          deactivatedCount: (stats?.totalDeactivatedSoFar ?? 0) + deactivatedCount,
          errorCount,
          skippedCount: merged.skippedCount,
          durationMs: stats?.durationMs ?? Date.now() - startedAt,
          errorMessage: aborted ? abortReason || "Sincronización interrumpida" : null,
          events:
            merged.events.length > 0
              ? (merged.events as unknown as Prisma.InputJsonValue)
              : Prisma.DbNull,
          lastBatchAt: now,
          finishedAt: now,
        },
      });
    }

    if (isFinalBatch && !aborted) {
      await runSyncLogRetention(now).catch(() => null);
    }

    return NextResponse.json({
      ok: true,
      created: createdCount,
      updated: updatedCount,
      deactivated: deactivatedCount,
      errors: errorCount,
    });
  } catch (error) {
    console.error("Error in POST /api/sync/products:", error);
    await prisma.syncLog
      .create({
        data: {
          trigger: "AUTO",
          status: "ERROR",
          errorCount: 1,
          durationMs: Date.now() - startedAt,
          errorMessage: "Error interno al procesar lote de sincronización",
          events: [
            {
              type: "ERROR",
              whatHappened: "Falló el guardado de un lote de sincronización",
              why: "Ocurrió un error interno del servidor al procesar los datos.",
              actionRequired:
                "Volvé a intentar desde la PC del local o revisá el detalle si vuelve a ocurrir.",
            },
          ] as unknown as Prisma.InputJsonValue,
          lastBatchAt: now,
          finishedAt: now,
        },
      })
      .catch(() => {});

    return NextResponse.json(
      { error: "Error interno al procesar la sincronización" },
      { status: 500 },
    );
  }
}
