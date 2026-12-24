import { AgentConfig } from "./config";
import { logger } from "./logger";

export interface SyncProductPayloadItem {
  sku: string;
  erpName: string;
  formattedName: string;
  price: number;
  stock: number;
  stockWithoutValidData: boolean;
  barcode: string | null;
  erpRubroCode: string | null;
  erpSubrubroCode: string | null;
  erpBrandCode: string | null;
  erpActive: boolean;
}

export interface SyncSkippedItem {
  sku?: string;
  productName?: string;
  reason: string;
}

export interface SyncBatchRequest {
  runId: string;
  batchIndex: number;
  totalBatches: number;
  products: SyncProductPayloadItem[];
  deletedSkus?: string[];
  skippedItems?: SyncSkippedItem[];
  trigger: "AUTO" | "CLI";
  isFinalBatch: boolean;
  aborted?: boolean;
  abortReason?: string;
  stats?: {
    totalRead: number;
    totalCreatedSoFar: number;
    totalUpdatedSoFar: number;
    totalDeactivatedSoFar: number;
    durationMs: number;
  };
}

export interface SyncBatchResponse {
  ok: boolean;
  created: number;
  updated: number;
  deactivated: number;
  errors?: number;
}

const MAX_RETRIES = 3;

async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      return await fn();
    } catch (error) {
      const status = (error as { status?: number }).status;
      const isClientError = typeof status === "number" && status >= 400 && status < 500;
      if (attempt === MAX_RETRIES || isClientError) {
        throw error;
      }
      const delayMs = Math.pow(2, attempt) * 1000;
      logger.warn(`Reintento ${attempt + 1}/${MAX_RETRIES} en ${delayMs}ms...`, {
        error: error instanceof Error ? error.message : String(error),
      });
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw new Error("Unreachable retry state");
}

export async function sendSyncBatch(
  config: AgentConfig,
  payload: SyncBatchRequest,
): Promise<SyncBatchResponse> {
  const endpoint = `${config.api.baseUrl}/api/sync/products`;

  return withRetry(async () => {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Sync-Key": config.api.syncKey,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(config.api.timeoutMs),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const err = new Error(`API respondió HTTP ${response.status}`) as Error & { status?: number };
      err.status = response.status;
      throw err;
    }

    return data as SyncBatchResponse;
  });
}
