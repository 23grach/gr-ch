export type LocalizedText = {
  en: string;
  ru: string;
};

export function localized(en: string, ru = ""): LocalizedText {
  return { en, ru };
}

export function pickText(value: LocalizedText, locale: "en" | "ru"): string {
  if (locale === "ru" && value.ru) {
    return value.ru;
  }
  return value.en;
}

export function isLocalizedText(value: unknown): value is LocalizedText {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return typeof record.en === "string" && typeof record.ru === "string";
}
