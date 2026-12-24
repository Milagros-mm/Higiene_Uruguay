import crypto from "crypto";
import { AgentConfig } from "./config";
import { ApoloArticleRow, createApoloPool, fetchAllApoloArticles } from "./db";
import { cleanGescomText, formatProductName } from "./format";
import { loadSyncState, saveSyncState } from "./state";
import { sendSyncBatch, SyncProductPayloadItem, SyncSkippedItem } from "./apiClient";
import { logger } from "./logger";

export interface SyncRunOptions {
  forceFull: boolean;
  trigger: "AUTO" | "CLI";
}

function normalizeOptionalCode(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function mapApoloRow(row: ApoloArticleRow): SyncProductPayloadItem {
  const sku = cleanGescomText(row.sku);
  const erpName = cleanGescomText(row.rawName);
  const formattedName = formatProductName(row.rawName);

  const rawPrice = Number(row.price);
  const price = Number.isFinite(rawPrice) && rawPrice > 0 ? Math.round(rawPrice * 100) / 100 : 0;

  const rawStock = Number(row.stock);
  const stockWithoutValidData = !Number.isFinite(rawStock) || rawStock <= 0;
  const stock = stockWithoutValidData ? 0 : Math.floor(rawStock);

  const erpActive = Number(row.ADESACT) !== 1 && Number(row.ANOVENTA) !== 1;

  return {
    sku,
    erpName,
    formattedName,
    price,
    stock,
    stockWithoutValidData,
    barcode: normalizeOptionalCode(row.barcode),
    erpRubroCode: normalizeOptionalCode(row.erpRubroCode),
    erpSubrubroCode: normalizeOptionalCode(row.erpSubrubroCode),
    erpBrandCode: normalizeOptionalCode(row.erpBrandCode),
    erpActive,
  };
}

function computeProductHash(item: SyncProductPayloadItem): string {
  const fingerprint = [
    item.sku,
    item.erpName,
    item.formattedName,
    item.price,
    item.stock,
    item.stockWithoutValidData ? "1" : "0",
    item.barcode || "",
    item.erpRubroCode || "",
    item.erpSubrubroCode || "",
    item.erpBrandCode || "",
    item.erpActive ? "1" : "0",
  ].join("|");

  return crypto.createHash("sha256").update(fingerprint, "utf8").digest("hex");
}

export async function runSyncCycle(config: AgentConfig, options: SyncRunOptions): Promise<void> {
  const startedAt = Date.now();
  const runId = crypto.randomUUID();
  const pool = createApoloPool(config);

  logger.info("Iniciando sincronización Apollo -> Higiene Uruguay", {
    runId,
    forceFull: options.forceFull,
    trigger: options.trigger,
  });

  try {
    const rows = await fetchAllApoloArticles(pool);
    logger.info(`Artículos leídos de stock_articulo: ${rows.length}`);

    if (rows.length === 0) {
      logger.warn(
        "stock_articulo no devolvió filas; se omite sincronización para evitar bajas falsas.",
      );
      return;
    }

    const syncState = loadSyncState();
    const currentSkus = new Set<string>();
    const pendingHashes = new Map<string, string>();
    const changedProducts: SyncProductPayloadItem[] = [];
    const skippedItems: SyncSkippedItem[] = [];

    for (const row of rows) {
      const mapped = mapApoloRow(row);
      if (!mapped.sku || !mapped.erpName) {
        skippedItems.push({
          sku: mapped.sku || undefined,
          productName: mapped.erpName || cleanGescomText(row.rawName) || undefined,
          reason: !mapped.sku
            ? "El artículo no tiene código (ACOD) en Apollo."
            : "El artículo no tiene nombre (ADES) en Apollo.",
        });
        continue;
      }

      currentSkus.add(mapped.sku);
      const nextHash = computeProductHash(mapped);
      const prevHash = syncState.products[mapped.sku];

      if (options.forceFull || prevHash !== nextHash) {
        changedProducts.push(mapped);
        pendingHashes.set(mapped.sku, nextHash);
      }
    }

    // Detect SKUs that existed in previous state but were physically removed from Apollo.
    const deletedSkus = Object.keys(syncState.products).filter((sku) => !currentSkus.has(sku));

    if (changedProducts.length === 0 && deletedSkus.length === 0 && skippedItems.length === 0) {
      logger.info("Sin cambios detectados desde la última sincronización (0 requests enviados).");
      return;
    }

    logger.info("Cambios detectados para enviar", {
      changedOrNew: changedProducts.length,
      deletedSkus: deletedSkus.length,
      skippedItems: skippedItems.length,
    });

    const batchSize = config.batchSize;
    const totalBatches = Math.max(1, Math.ceil(changedProducts.length / batchSize));

    let totalCreated = 0;
    let totalUpdated = 0;
    let totalDeactivated = 0;

    for (let batchIndex = 0; batchIndex < totalBatches; batchIndex++) {
      const start = batchIndex * batchSize;
      const batch = changedProducts.slice(start, start + batchSize);
      const isFinalBatch = batchIndex === totalBatches - 1;
      const batchSkipped =
        batchIndex === 0 && skippedItems.length > 0 ? skippedItems.slice(0, 50) : undefined;

      try {
        const response = await sendSyncBatch(config, {
          runId,
          batchIndex,
          totalBatches,
          products: batch,
          deletedSkus: isFinalBatch && deletedSkus.length > 0 ? deletedSkus : undefined,
          skippedItems: batchSkipped,
          trigger: options.trigger,
          isFinalBatch,
          stats: isFinalBatch
            ? {
                totalRead: rows.length,
                totalCreatedSoFar: totalCreated,
                totalUpdatedSoFar: totalUpdated,
                totalDeactivatedSoFar: totalDeactivated,
                durationMs: Date.now() - startedAt,
              }
            : undefined,
        });

        totalCreated += response.created;
        totalUpdated += response.updated;
        totalDeactivated += response.deactivated;

        // Persist state incrementally after each successful batch so progress survives interruptions.
        for (const item of batch) {
          const hash = pendingHashes.get(item.sku);
          if (hash) {
            syncState.products[item.sku] = hash;
          }
        }
        if (isFinalBatch) {
          for (const sku of deletedSkus) {
            delete syncState.products[sku];
          }
        }
        syncState.lastSyncAt = new Date().toISOString();
        saveSyncState(syncState);

        logger.info(`Lote ${batchIndex + 1}/${totalBatches} procesado`, {
          created: response.created,
          updated: response.updated,
          deactivated: response.deactivated,
        });
      } catch (batchError) {
        const abortReason =
          batchError instanceof Error ? batchError.message : "Error al enviar lote";
        // Best-effort abort notice so the admin panel shows the exact failure immediately.
        await sendSyncBatch(config, {
          runId,
          batchIndex,
          totalBatches,
          products: [],
          trigger: options.trigger,
          isFinalBatch: false,
          aborted: true,
          abortReason: `Se interrumpió en el lote ${batchIndex + 1}/${totalBatches}: ${abortReason}`,
        }).catch(() => {});
        throw batchError;
      }
    }

    logger.info("Sincronización finalizada correctamente", {
      runId,
      totalRead: rows.length,
      totalCreated,
      totalUpdated,
      totalDeactivated,
      durationMs: Date.now() - startedAt,
    });
  } finally {
    await pool.end().catch(() => {});
  }
}
