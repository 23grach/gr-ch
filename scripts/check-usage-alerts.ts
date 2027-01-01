import { readFileSync } from "node:fs";
import { getSql, hasDatabaseUrl } from "../lib/db";
import {
  alertAmount,
  bytesToGigabytes,
  crossedAlert,
  findLimit,
  readUsageAlertConfig,
} from "../lib/usage-alerts";

const config = readUsageAlertConfig(
  JSON.parse(readFileSync("config/usage-alerts.json", "utf8")),
);

for (const limit of config.limits) {
  const half = alertAmount(limit, config.threshold);
  process.stdout.write(
    `${limit.id}: alert at ${half} ${limit.unit} (50% of ${limit.amount})\n`,
  );
}

async function readNeonStorageGigabytes(): Promise<number> {
  const sql = getSql();
  const rows = (await sql`
    SELECT pg_database_size(current_database()) AS bytes
  `) as { bytes: string | number }[];
  const bytes = Number(rows[0]?.bytes ?? 0);
  if (!Number.isFinite(bytes) || bytes < 0) {
    throw new Error("Neon storage size is invalid");
  }
  return bytesToGigabytes(bytes);
}

async function main() {
  if (!hasDatabaseUrl()) {
    if (process.env.VERCEL) {
      throw new Error("DATABASE_URL is required to check Neon storage alerts");
    }
    process.stdout.write("Neon storage live check skipped without DATABASE_URL\n");
    return;
  }

  const used = await readNeonStorageGigabytes();
  const limit = findLimit(config, "neon-storage");
  process.stdout.write(
    `neon-storage: ${used} ${limit.unit} used, alert at ${alertAmount(limit, config.threshold)} ${limit.unit}\n`,
  );
  if (crossedAlert(used, limit, config.threshold)) {
    process.stdout.write(
      `USAGE ALERT: neon-storage is at ${used} ${limit.unit}, at or over 50% of ${limit.amount} ${limit.unit}\n`,
    );
  }
}

main().catch((error: unknown) => {
  const message =
    error instanceof Error ? error.message : "Usage alert check failed";
  process.stderr.write(`${message}\n`);
  process.exit(1);
});
