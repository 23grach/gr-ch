export const BOOK_STATUSES = ["read", "want", "reading", "abandoned"] as const;

export type BookStatus = (typeof BOOK_STATUSES)[number];

export const BOOK_STATUS_LABELS: Record<BookStatus, string> = {
  read: "Read",
  want: "Want to read",
  reading: "Reading",
  abandoned: "Abandoned",
};

export const MONTH_LABELS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export function isBookStatus(value: unknown): value is BookStatus {
  return (
    typeof value === "string" &&
    (BOOK_STATUSES as readonly string[]).includes(value)
  );
}

export function parseRating(value: unknown): number | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > 5) {
    throw new Error("Rating must be from 1 to 5");
  }
  return value;
}

export function parseReadMonth(value: unknown): number | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > 12
  ) {
    throw new Error("Month must be from 1 to 12");
  }
  return value;
}

export function parseReadYear(value: unknown): number | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 1000 ||
    value > 9999
  ) {
    throw new Error("Year must be a four-digit year");
  }
  return value;
}

export function parseBookLink(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  if (typeof value !== "string") {
    throw new Error("Link must be a URL");
  }
  const link = value.trim();
  if (!link) {
    return "";
  }
  let parsed: URL;
  try {
    parsed = new URL(link);
  } catch {
    throw new Error("Link must be a URL");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Link must be a URL");
  }
  return parsed.toString();
}

export function slugFromTitle(title: string): string {
  const slug = title
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return slug || "book";
}

export function uniqueSlug(base: string, taken: string[]): string {
  if (!taken.includes(base)) {
    return base;
  }
  let suffix = 2;
  while (taken.includes(`${base}-${suffix}`)) {
    suffix += 1;
  }
  return `${base}-${suffix}`;
}

export function parseCategoryIds(value: unknown): string[] {
  if (value === undefined || value === null) {
    return [];
  }
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new Error("Categories must be a list of ids");
  }
  return [...new Set(value.map((item) => item.trim()).filter(Boolean))];
}
