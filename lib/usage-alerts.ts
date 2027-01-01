export type UsageLimit = {
  id: string;
  provider: "vercel" | "neon";
  plan: string;
  amount: number;
  unit: string;
};

export type UsageAlertConfig = {
  threshold: number;
  limits: UsageLimit[];
};

export const REQUIRED_LIMIT_IDS = [
  "vercel-global-config-reads",
  "vercel-global-config-writes",
  "vercel-fast-data-transfer",
  "vercel-fast-origin-transfer",
  "vercel-cdn-requests",
  "vercel-function-invocations",
  "vercel-active-cpu",
  "vercel-provisioned-memory",
  "vercel-image-transformations",
  "vercel-image-cache-reads",
  "vercel-image-cache-writes",
  "vercel-speed-insights-events",
  "vercel-web-analytics-events",
  "vercel-workflow-events",
  "vercel-workflow-data-written",
  "vercel-connect-token-requests",
  "vercel-connect-triggers",
  "neon-projects",
  "neon-branches",
  "neon-compute",
  "neon-storage",
  "neon-storage-account",
  "neon-transfer",
  "neon-history",
  "neon-snapshots",
  "neon-auth-mau",
  "neon-object-storage",
  "neon-function-active-capacity",
  "neon-function-waiting-capacity",
  "neon-function-invocations",
] as const;

export function alertAmount(limit: UsageLimit, threshold: number): number {
  return limit.amount * threshold;
}

export function crossedAlert(
  used: number,
  limit: UsageLimit,
  threshold: number,
): boolean {
  return used >= alertAmount(limit, threshold);
}

export function findLimit(
  config: UsageAlertConfig,
  id: string,
): UsageLimit {
  const limit = config.limits.find((item) => item.id === id);
  if (!limit) {
    throw new Error(`Usage alert config is missing ${id}`);
  }
  return limit;
}

export function bytesToGigabytes(bytes: number): number {
  return bytes / 1_000_000_000;
}

export function readUsageAlertConfig(value: unknown): UsageAlertConfig {
  if (typeof value !== "object" || value === null) {
    throw new Error("Usage alert config is missing");
  }
  const record = value as Record<string, unknown>;
  if (record.threshold !== 0.5) {
    throw new Error("Usage alerts must fire at 50% of each free limit");
  }
  if (!Array.isArray(record.limits) || record.limits.length === 0) {
    throw new Error("Usage alert config has no limits");
  }
  const limits = record.limits.map((item, index) => {
    if (typeof item !== "object" || item === null) {
      throw new Error(`Usage limit ${index} is invalid`);
    }
    const limit = item as Record<string, unknown>;
    if (
      typeof limit.id !== "string" ||
      (limit.provider !== "vercel" && limit.provider !== "neon") ||
      typeof limit.plan !== "string" ||
      typeof limit.amount !== "number" ||
      typeof limit.unit !== "string"
    ) {
      throw new Error(`Usage limit ${index} is invalid`);
    }
    if (!(limit.amount > 0)) {
      throw new Error(`Usage limit ${limit.id} must be greater than zero`);
    }
    const provider: UsageLimit["provider"] = limit.provider;
    return {
      id: limit.id,
      provider,
      plan: limit.plan,
      amount: limit.amount,
      unit: limit.unit,
    };
  });
  const ids = new Set(limits.map((limit) => limit.id));
  for (const id of REQUIRED_LIMIT_IDS) {
    if (!ids.has(id)) {
      throw new Error(`Usage alert config is missing ${id}`);
    }
  }
  return { threshold: 0.5, limits };
}
