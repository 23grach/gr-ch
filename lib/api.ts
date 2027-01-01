import { getSql, hasDatabaseUrl } from "./db";
import { isLocalizedText, type LocalizedText } from "./text";

export type Book = {
  id: string;
  slug: string;
  title: LocalizedText;
  authors: LocalizedText;
};

export type NewBook = {
  slug: string;
  title: LocalizedText;
  authors: LocalizedText;
};

type BookRow = {
  id: string;
  slug: string;
  title: unknown;
  authors: unknown;
};

function asLocalized(value: unknown): LocalizedText {
  const parsed = typeof value === "string" ? JSON.parse(value) : value;
  if (!isLocalizedText(parsed)) {
    throw new Error("Book row is missing localized text");
  }
  return parsed;
}

function parseBook(row: BookRow): Book {
  return {
    id: row.id,
    slug: row.slug,
    title: asLocalized(row.title),
    authors: asLocalized(row.authors),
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
}

export async function listBooks(): Promise<Book[]> {
  if (!hasDatabaseUrl()) {
    return [];
  }
  await ensureSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT id, slug, title, authors
    FROM books
    ORDER BY slug
  `) as BookRow[];
  return rows.map(parseBook);
}

export async function getBookBySlug(slug: string): Promise<Book | null> {
  const books = await listBooks();
  return books.find((book) => book.slug === slug) ?? null;
}

export type BookUpdate = {
  id: string;
  title: LocalizedText;
  authors: LocalizedText;
};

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
      authors = ${JSON.stringify(input.authors)}::jsonb
    WHERE id = ${input.id}
    RETURNING id, slug, title, authors
  `) as BookRow[];
  if (!rows[0]) {
    throw new Error("Book update returned no row");
  }
  return parseBook(rows[0]);
}

export async function createBook(input: NewBook): Promise<Book> {
  if (!input.slug.trim()) {
    throw new Error("Book slug is required");
  }
  if (!input.title.en.trim()) {
    throw new Error("English book title is required");
  }
  if (!input.authors.en.trim()) {
    throw new Error("English book authors are required");
  }
  await ensureSchema();
  const sql = getSql();
  const existing = (await sql`
    SELECT id, slug, title, authors
    FROM books
    WHERE slug = ${input.slug}
  `) as BookRow[];
  if (existing[0]) {
    return parseBook(existing[0]);
  }
  const id = crypto.randomUUID();
  const rows = (await sql`
    INSERT INTO books (id, slug, title, authors)
    VALUES (
      ${id},
      ${input.slug},
      ${JSON.stringify(input.title)}::jsonb,
      ${JSON.stringify(input.authors)}::jsonb
    )
    RETURNING id, slug, title, authors
  `) as BookRow[];
  if (!rows[0]) {
    throw new Error("Book insert returned no row");
  }
  return parseBook(rows[0]);
}

export function rejectPublicWrite(): Response {
  return Response.json({ error: "Unauthorized" }, { status: 401 });
}
