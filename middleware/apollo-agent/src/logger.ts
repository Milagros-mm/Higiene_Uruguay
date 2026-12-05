import fs from "fs";
import path from "path";

type LogLevel = "INFO" | "WARN" | "ERROR";

const LOGS_DIR = path.resolve(__dirname, "../logs");

function ensureLogsDir(): void {
  if (!fs.existsSync(LOGS_DIR)) {
    fs.mkdirSync(LOGS_DIR, { recursive: true });
  }
}

function getLogFilePath(now: Date): string {
  const datePart = now.toISOString().slice(0, 10);
  return path.join(LOGS_DIR, `sync-${datePart}.log`);
}

function sanitizeLogText(value: string): string {
  return value.replace(/[\r\n\t]+/g, " ").slice(0, 500);
}

function writeLine(level: LogLevel, message: string, meta?: Record<string, unknown>): void {
  const now = new Date();
  const timestamp = now.toISOString().replace("T", " ").slice(0, 19);
  const safeMeta: Record<string, string | number | boolean> = {};
  if (meta) {
    for (const [key, val] of Object.entries(meta)) {
      if (typeof val === "number" || typeof val === "boolean") {
        safeMeta[key] = val;
      } else if (typeof val === "string") {
        safeMeta[key] = sanitizeLogText(val);
      }
    }
  }
  const serializedMeta = Object.keys(safeMeta).length > 0 ? ` ${JSON.stringify(safeMeta)}` : "";
  const line = `[${timestamp}] [${level}] ${sanitizeLogText(message)}${serializedMeta}`;

  if (level === "ERROR") {
    console.error(line);
  } else if (level === "WARN") {
    console.warn(line);
  } else {
    console.info(line);
  }

  try {
    ensureLogsDir();
    fs.appendFileSync(getLogFilePath(now), `${line}\n`, "utf8");
  } catch {
    // Do not crash sync cycle if log disk write fails.
  }
}

export const logger = {
  info: (message: string, meta?: Record<string, unknown>) => writeLine("INFO", message, meta),
  warn: (message: string, meta?: Record<string, unknown>) => writeLine("WARN", message, meta),
  error: (message: string, meta?: Record<string, unknown>) => writeLine("ERROR", message, meta),
};
