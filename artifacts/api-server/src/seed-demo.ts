import { pool } from "@workspace/db";
import { logger } from "./lib/logger";
import { seedDemoData } from "./lib/demo-seed";

seedDemoData()
  .then((counts) => {
    logger.info({ event: "demo_seed_complete", ...counts }, "Demo seed complete");
  })
  .catch(() => {
    logger.error({ event: "demo_seed_failed" }, "Demo seed failed");
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
