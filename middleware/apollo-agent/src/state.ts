import fs from "fs";
import path from "path";
import { logger } from "./logger";

export interface SyncState {
  products: Record<string, string>;
  lastSyncAt: string | null;
}

const STATE_FILE_PATH = path.resolve(__dirname, "../sync-state.json");

export function loadSyncState(): SyncState {
  try {
    if (fs.existsSync(STATE_FILE_PATH)) {
      const raw = fs.readFileSync(STATE_FILE_PATH, "utf8");
      const parsed = JSON.parse(raw) as Partial<SyncState>;
      return {
        products: parsed.products && typeof parsed.products === "object" ? parsed.products : {},
        lastSyncAt: typeof parsed.lastSyncAt === "string" ? parsed.lastSyncAt : null,
      };
    }
  } catch (error) {
    logger.warn("No se pudo leer sync-state.json, iniciando estado limpio", {
      error: error instanceof Error ? error.message : String(error),
    });
  }
  return { products: {}, lastSyncAt: null };
}

export function saveSyncState(state: SyncState): void {
  const tempPath = `${STATE_FILE_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(state, null, 2), "utf8");
  fs.renameSync(tempPath, STATE_FILE_PATH);
}
