import { getSql, hasDatabaseUrl } from "./db";
import {
  isBookStatus,
  parseBookLink,
  parseCategoryIds,
  parseRating,
  parseReadMonth,
  parseReadYear,
  slugFromTitle,
  uniqueSlug,
  type BookStatus,
} from "./books";
import {
  listBookCategoryIds,
  setBookCategories,
  ensureTagSchema,
} from "./tags";
import { isLocalizedText, localized, type LocalizedText } from "./text";

export type Book = {
  id: string;
  slug: string;
  title: LocalizedText;
  authors: LocalizedText;
  status: BookStatus;
  genre: LocalizedText;
  categoryIds: string[];
  rating: number | null;
  readYear: number | null;
  readMonth: number | null;
  description: LocalizedText;
  review: LocalizedText;
  link: string;
};

export type NewBook = {
  slug?: string;
  title: LocalizedText;
  authors: LocalizedText;
  status?: BookStatus;
  genre?: LocalizedText;
  categoryIds?: string[];
  rating?: number | null;
  readYear?: number | null;
  readMonth?: number | null;
  description?: LocalizedText;
  review?: LocalizedText;
  link?: string;
};

type BookRow = {
  id: string;
  slug: string;
  title: unknown;
  authors: unknown;
  status: unknown;
  genre: unknown;
  rating: unknown;
  read_year: unknown;
  read_month: unknown;
  description: unknown;
  review: unknown;
  link: unknown;
};

function asLocalized(value: unknown): LocalizedText {
  const parsed = typeof value === "string" ? JSON.parse(value) : value;
  if (!isLocalizedText(parsed)) {
    throw new Error("Book row is missing localized text");
  }
  return parsed;
}

function asOptionalLocalized(value: unknown): LocalizedText {
  if (value === null || value === undefined || value === "") {
    return localized("");
  }
  return asLocalized(value);
}

function asStatus(value: unknown): BookStatus {
  if (!isBookStatus(value)) {
    throw new Error("Book row has an unknown status");
  }
  return value;
}

function asOptionalInt(value: unknown): number | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(parsed)) {
    throw new Error("Book row has an invalid number");
  }
  return parsed;
}

function parseBook(row: BookRow, categoryIds: string[]): Book {
  return {
    id: row.id,
    slug: row.slug,
    title: asLocalized(row.title),
    authors: asLocalized(row.authors),
    status: asStatus(row.status ?? "want"),
    genre: asOptionalLocalized(row.genre),
    categoryIds,
    rating: asOptionalInt(row.rating),
    readYear: asOptionalInt(row.read_year),
    readMonth: asOptionalInt(row.read_month),
    description: asOptionalLocalized(row.description),
    review: asOptionalLocalized(row.review),
    link: typeof row.link === "string" ? row.link : "",
  };
}

export async function ensureSchema(): Promise<void> {
  const sql = getSql();
  await sql`
    CREATE TABLE IF NOT EXISTS books (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title JSONB NOT NULL,
      authors JSONB NOT NULL
    )
  `;
  await sql`ALTER TABLE books ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'want'`;
  await sql`ALTER TABLE books ADD COLUMN IF NOT EXISTS genre JSONB NOT NULL DEFAULT '{"en":"","ru":""}'::jsonb`;
  await sql`ALTER TABLE books ADD COLUMN IF NOT EXISTS rating INTEGER`;
  await sql`ALTER TABLE books ADD COLUMN IF NOT EXISTS read_year INTEGER`;
  await sql`ALTER TABLE books ADD COLUMN IF NOT EXISTS read_month INTEGER`;
  await sql`ALTER TABLE books ADD COLUMN IF NOT EXISTS description JSONB NOT NULL DEFAULT '{"en":"","ru":""}'::jsonb`;
  await sql`ALTER TABLE books ADD COLUMN IF NOT EXISTS review JSONB NOT NULL DEFAULT '{"en":"","ru":""}'::jsonb`;
  await sql`ALTER TABLE books ADD COLUMN IF NOT EXISTS link TEXT NOT NULL DEFAULT ''`;
  await ensureTagSchema();
}

async function takenSlugs(): Promise<string[]> {
  const sql = getSql();
  const rows = (await sql`
    SELECT slug
    FROM books
  `) as { slug: string }[];
  return rows.map((row) => row.slug);
}

async function readBookRows(): Promise<BookRow[]> {
  const sql = getSql();
  return (await sql`
    SELECT
      id,
      slug,
      title,
      authors,
      status,
      genre,
      rating,
      read_year,
      read_month,
      description,
      review,
      link
    FROM books
    ORDER BY slug
  `) as BookRow[];
}

export async function listBooks(): Promise<Book[]> {
  if (!hasDatabaseUrl()) {
    return [];
  }
  await ensureSchema();
  const rows = await readBookRows();
  const categories = await listBookCategoryIds();
  return rows.map((row) => parseBook(row, categories.get(row.id) ?? []));
}

export async function getBookBySlug(slug: string): Promise<Book | null> {
  const books = await listBooks();
  return books.find((book) => book.slug === slug) ?? null;
}

export async function getBookById(id: string): Promise<Book | null> {
  const books = await listBooks();
  return books.find((book) => book.id === id) ?? null;
}

export type BookUpdate = {
  id: string;
  title: LocalizedText;
  authors: LocalizedText;
  status: BookStatus;
  genre: LocalizedText;
  categoryIds: string[];
  rating: number | null;
  readYear: number | null;
  readMonth: number | null;
  description: LocalizedText;
  review: LocalizedText;
  link: string;
};

export function readBookUpdate(value: unknown): BookUpdate {
  if (typeof value !== "object" || value === null) {
    throw new Error("Invalid book");
  }
  const record = value as Record<string, unknown>;
  if (typeof record.id !== "string" || !record.id.trim()) {
    throw new Error("Book id is required");
  }
  if (!isLocalizedText(record.title) || !record.title.en.trim()) {
    throw new Error("English book title is required");
  }
  if (!isLocalizedText(record.authors) || !record.authors.en.trim()) {
    throw new Error("English book authors are required");
  }
  if (!isBookStatus(record.status)) {
    throw new Error("Book status is invalid");
  }
  if (!isLocalizedText(record.genre)) {
    throw new Error("Invalid book");
  }
  if (!isLocalizedText(record.description) || !isLocalizedText(record.review)) {
    throw new Error("Invalid book");
  }
  return {
    id: record.id,
    title: {
      en: record.title.en.trim(),
      ru: record.title.ru,
    },
    authors: {
      en: record.authors.en.trim(),
      ru: record.authors.ru,
    },
    status: record.status,
    genre: {
      en: record.genre.en.trim(),
      ru: record.genre.ru,
    },
    categoryIds: parseCategoryIds(record.categoryIds),
    rating: parseRating(record.rating),
    readYear: parseReadYear(record.readYear),
    readMonth: parseReadMonth(record.readMonth),
    description: {
      en: record.description.en.trim(),
      ru: record.description.ru,
    },
    review: {
      en: record.review.en.trim(),
      ru: record.review.ru,
    },
    link: parseBookLink(record.link),
  };
}

export async function updateBook(input: BookUpdate): Promise<Book> {
  if (!input.id.trim()) {
    throw new Error("Book id is required");
  }
  if (!input.title.en.trim()) {
    throw new Error("English book title is required");
  }
  if (!input.authors.en.trim()) {
    throw new Error("English book authors are required");
  }
  await ensureSchema();
  const sql = getSql();
  const rows = (await sql`
    UPDATE books
    SET
      title = ${JSON.stringify(input.title)}::jsonb,
      authors = ${JSON.stringify(input.authors)}::jsonb,
      status = ${input.status},
      genre = ${JSON.stringify(input.genre)}::jsonb,
      rating = ${input.rating},
      read_year = ${input.readYear},
      read_month = ${input.readMonth},
      description = ${JSON.stringify(input.description)}::jsonb,
      review = ${JSON.stringify(input.review)}::jsonb,
      link = ${input.link}
    WHERE id = ${input.id}
    RETURNING
      id,
      slug,
      title,
      authors,
      status,
      genre,
      rating,
      read_year,
      read_month,
      description,
      review,
      link
  `) as BookRow[];
  if (!rows[0]) {
    throw new Error("Book update returned no row");
  }
  const categoryIds = await setBookCategories(input.id, input.categoryIds);
  return parseBook(rows[0], categoryIds);
}

export async function createBook(input: NewBook): Promise<Book> {
  if (!input.title.en.trim()) {
    throw new Error("English book title is required");
  }
  if (!input.authors.en.trim()) {
    throw new Error("English book authors are required");
  }
  await ensureSchema();
  const sql = getSql();
  const requestedSlug = input.slug?.trim() ?? "";
  if (requestedSlug) {
    const existing = (await sql`
      SELECT
        id,
        slug,
        title,
        authors,
        status,
        genre,
        rating,
        read_year,
        read_month,
        description,
        review,
        link
      FROM books
      WHERE slug = ${requestedSlug}
    `) as BookRow[];
    if (existing[0]) {
      const categories = await listBookCategoryIds();
      return parseBook(existing[0], categories.get(existing[0].id) ?? []);
    }
  }
  const slug = requestedSlug
    ? requestedSlug
    : uniqueSlug(slugFromTitle(input.title.en), await takenSlugs());
  const id = crypto.randomUUID();
  const status = input.status ?? "want";
  const genre = input.genre ?? localized("");
  const description = input.description ?? localized("");
  const review = input.review ?? localized("");
  const rating = input.rating ?? null;
  const readYear = input.readYear ?? null;
  const readMonth = input.readMonth ?? null;
  const link = input.link ?? "";
  const rows = (await sql`
    INSERT INTO books (
      id,
      slug,
      title,
      authors,
      status,
      genre,
      rating,
      read_year,
      read_month,
      description,
      review,
      link
    )
    VALUES (
      ${id},
      ${slug},
      ${JSON.stringify(input.title)}::jsonb,
      ${JSON.stringify(input.authors)}::jsonb,
      ${status},
      ${JSON.stringify(genre)}::jsonb,
      ${rating},
      ${readYear},
      ${readMonth},
      ${JSON.stringify(description)}::jsonb,
      ${JSON.stringify(review)}::jsonb,
      ${link}
    )
    RETURNING
      id,
      slug,
      title,
      authors,
      status,
      genre,
      rating,
      read_year,
      read_month,
      description,
      review,
      link
  `) as BookRow[];
  if (!rows[0]) {
    throw new Error("Book insert returned no row");
  }
  const categoryIds = await setBookCategories(id, input.categoryIds ?? []);
  return parseBook(rows[0], categoryIds);
}

export function rejectPublicWrite(): Response {
  return Response.json({ error: "Unauthorized" }, { status: 401 });
}
