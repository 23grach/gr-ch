import { readFileSync } from "node:fs";
import { alertAmount, readUsageAlertConfig } from "../lib/usage-alerts";

const config = readUsageAlertConfig(
  JSON.parse(readFileSync("config/usage-alerts.json", "utf8")),
);

for (const limit of config.limits) {
  const half = alertAmount(limit, config.threshold);
  process.stdout.write(
    `${limit.id}: alert at ${half} ${limit.unit} (50% of ${limit.amount})\n`,
  );
}
