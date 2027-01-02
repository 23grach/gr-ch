import type { BookStatus } from "./books";

export const EDITOR_STATUS_ORDER: BookStatus[] = [
  "want",
  "reading",
  "read",
  "abandoned",
];

export type BookFormValues = {
  title: string;
  authors: string;
  link: string;
  readYear: string;
  readMonth: string;
};

export type BookFormErrors = {
  title?: string;
  authors?: string;
  link?: string;
  readYear?: string;
};

export function bookFormErrors(values: BookFormValues): BookFormErrors {
  const errors: BookFormErrors = {};
  if (!values.title.trim()) {
    errors.title = "Enter a title.";
  }
  if (!values.authors.trim()) {
    errors.authors = "Enter an author.";
  }
  const link = values.link.trim();
  if (link) {
    try {
      const parsed = new URL(link);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        errors.link = "Enter a full link, starting with https://.";
      }
    } catch {
      errors.link = "Enter a full link, starting with https://.";
    }
  }
  const year = values.readYear.trim();
  if (year && !/^\d{4}$/.test(year)) {
    errors.readYear = "Enter a four-digit year.";
  } else if (values.readMonth.trim() && !year) {
    errors.readYear = "Enter the year too.";
  }
  return errors;
}

export function firstBookFormError(
  errors: BookFormErrors,
): keyof BookFormErrors | null {
  if (errors.title) {
    return "title";
  }
  if (errors.authors) {
    return "authors";
  }
  if (errors.link) {
    return "link";
  }
  if (errors.readYear) {
    return "readYear";
  }
  return null;
}
