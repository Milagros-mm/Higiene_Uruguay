import dotenv from "dotenv";
import fs from "fs";
import path from "path";

const cwdEnvPath = path.resolve(process.cwd(), ".env");
const parentEnvPath = path.resolve(__dirname, "../.env");

if (fs.existsSync(cwdEnvPath)) {
  dotenv.config({ path: cwdEnvPath, override: true });
} else if (fs.existsSync(parentEnvPath)) {
  dotenv.config({ path: parentEnvPath, override: true });
}

export interface AgentConfig {
  gescomDb: {
    host: string;
    port: number;
    database: string;
    user: string;
    password: string;
  };
  api: {
    baseUrl: string;
    syncKey: string;
    timeoutMs: number;
  };
  batchSize: number;
}

const DEFAULT_BATCH_SIZE = 100;
const MAX_BATCH_SIZE = 200;
const DEFAULT_HTTP_TIMEOUT_MS = 30_000;

export function loadConfig(): AgentConfig {
  const baseUrl = (process.env.API_BASE_URL || "").trim().replace(/\/+$/, "");
  const syncKey = (process.env.API_SYNC_KEY || "").trim();

  if (!baseUrl) {
    throw new Error("Falta API_BASE_URL en el archivo .env del agente");
  }
  if (!syncKey) {
    throw new Error("Falta API_SYNC_KEY en el archivo .env del agente");
  }

  const rawBatch = parseInt(process.env.SYNC_BATCH_SIZE || String(DEFAULT_BATCH_SIZE), 10);
  const batchSize = Number.isFinite(rawBatch)
    ? Math.min(MAX_BATCH_SIZE, Math.max(10, rawBatch))
    : DEFAULT_BATCH_SIZE;

  const rawPort = parseInt(process.env.GESCOM_DB_PORT || "3306", 10);
  const database = (process.env.GESCOM_DB_NAME || "").trim();
  const user = (process.env.GESCOM_DB_USER || "").trim();
  const password = process.env.GESCOM_DB_PASS;

  if (!database) {
    throw new Error("Falta GESCOM_DB_NAME en el archivo .env del agente");
  }
  if (!user) {
    throw new Error("Falta GESCOM_DB_USER en el archivo .env del agente");
  }
  if (password === undefined) {
    throw new Error("Falta GESCOM_DB_PASS en el archivo .env del agente");
  }

  return {
    gescomDb: {
      host: (process.env.GESCOM_DB_HOST || "localhost").trim(),
      port: Number.isFinite(rawPort) ? rawPort : 3306,
      database,
      user,
      password,
    },
    api: {
      baseUrl,
      syncKey,
      timeoutMs: DEFAULT_HTTP_TIMEOUT_MS,
    },
    batchSize,
  };
}
