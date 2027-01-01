export type BudgetConfig = {
  javascriptGzipBytes: number;
  firstPaintMs: number;
  layoutShift: number;
  pages: string[];
};

export function readBudgetConfig(value: unknown): BudgetConfig {
  if (typeof value !== "object" || value === null) {
    throw new Error("Budget config is missing");
  }
  const record = value as Record<string, unknown>;
  if (
    typeof record.javascriptGzipBytes !== "number" ||
    typeof record.firstPaintMs !== "number" ||
    typeof record.layoutShift !== "number" ||
    !Array.isArray(record.pages)
  ) {
    throw new Error("Budget config is invalid");
  }
  if (
    !(record.javascriptGzipBytes > 0) ||
    !(record.firstPaintMs > 0) ||
    !(record.layoutShift > 0)
  ) {
    throw new Error("Budget values must be greater than zero");
  }
  const pages = record.pages.map((page, index) => {
    if (typeof page !== "string" || !page.startsWith("/")) {
      throw new Error(`Budget page ${index} is invalid`);
    }
    return page;
  });
  if (pages.length === 0) {
    throw new Error("Budget config has no pages");
  }
  return {
    javascriptGzipBytes: record.javascriptGzipBytes,
    firstPaintMs: record.firstPaintMs,
    layoutShift: record.layoutShift,
    pages,
  };
}

export function scriptSources(html: string): string[] {
  const sources: string[] = [];
  const pattern = /<script([^>]*)>/g;
  let match = pattern.exec(html);
  while (match) {
    const attrs = match[1] ?? "";
    if (/\bnoModule\b/i.test(attrs)) {
      match = pattern.exec(html);
      continue;
    }
    const src = attrs.match(/\ssrc="([^"]+)"/);
    if (src?.[1]) {
      sources.push(src[1]);
    }
    match = pattern.exec(html);
  }
  return sources;
}
