import { loadConfig } from "./config";
import { runSyncCycle } from "./sync";
import { logger } from "./logger";

async function main(): Promise<void> {
  const args = new Set(process.argv.slice(2));
  const forceFull = args.has("--full");
  const trigger = args.has("--cli") ? "CLI" : "AUTO";

  const config = loadConfig();
  await runSyncCycle(config, { forceFull, trigger });
}

main()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    logger.error("Error fatal durante la sincronización", {
      error: error instanceof Error ? error.message : String(error),
    });
    process.exit(1);
  });
