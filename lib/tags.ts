import { getSql, hasDatabaseUrl } from "./db";
import { slugFromTitle, uniqueSlug } from "./books";
import { isLocalizedText, localized, type LocalizedText } from "./text";

export const TAG_KINDS = ["book"] as const;

export type TagKind = (typeof TAG_KINDS)[number];

export type Tag = {
  id: string;
  slug: string;
  kind: TagKind;
  name: LocalizedText;
};

export type NewTag = {
  kind: TagKind;
  name: LocalizedText;
};

type TagRow = {
  id: string;
  slug: string;
  kind: string;
  name: unknown;
};

export function isTagKind(value: unknown): value is TagKind {
  return typeof value === "string" && (TAG_KINDS as readonly string[]).includes(value);
}

function asLocalized(value: unknown): LocalizedText {
  const parsed = typeof value === "string" ? JSON.parse(value) : value;
  if (!isLocalizedText(parsed)) {
    throw new Error("Tag row is missing localized text");
  }
  return parsed;
}

function parseTag(row: TagRow): Tag {
  if (!isTagKind(row.kind)) {
    throw new Error("Tag row has an unknown kind");
  }
  return {
    id: row.id,
    slug: row.slug,
    kind: row.kind,
    name: asLocalized(row.name),
  };
}

export async function ensureTagSchema(): Promise<void> {
  const sql = getSql();
  await sql`
    CREATE TABLE IF NOT EXISTS tags (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL,
      kind TEXT NOT NULL,
      name JSONB NOT NULL,
      UNIQUE (kind, slug)
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS book_tags (
      book_id TEXT NOT NULL,
      tag_id TEXT NOT NULL,
      PRIMARY KEY (book_id, tag_id)
    )
  `;
}

export async function listTags(kind: TagKind): Promise<Tag[]> {
  if (!hasDatabaseUrl()) {
    return [];
  }
  await ensureTagSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT id, slug, kind, name
    FROM tags
    WHERE kind = ${kind}
    ORDER BY slug
  `) as TagRow[];
  return rows.map(parseTag);
}

export async function listBookCategoryIds(): Promise<Map<string, string[]>> {
  const assigned = new Map<string, string[]>();
  if (!hasDatabaseUrl()) {
    return assigned;
  }
  await ensureTagSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT book_id, tag_id
    FROM book_tags
    ORDER BY tag_id
  `) as { book_id: string; tag_id: string }[];
  for (const row of rows) {
    const current = assigned.get(row.book_id) ?? [];
    current.push(row.tag_id);
    assigned.set(row.book_id, current);
  }
  return assigned;
}

export async function createTag(input: NewTag): Promise<Tag> {
  if (!input.name.en.trim()) {
    throw new Error("English category name is required");
  }
  await ensureTagSchema();
  const sql = getSql();
  const existing = await listTags(input.kind);
  const slug = uniqueSlug(
    slugFromTitle(input.name.en),
    existing.map((tag) => tag.slug),
  );
  const id = crypto.randomUUID();
  const name = localized(input.name.en.trim(), input.name.ru);
  const rows = (await sql`
    INSERT INTO tags (id, slug, kind, name)
    VALUES (
      ${id},
      ${slug},
      ${input.kind},
      ${JSON.stringify(name)}::jsonb
    )
    RETURNING id, slug, kind, name
  `) as TagRow[];
  if (!rows[0]) {
    throw new Error("Tag insert returned no row");
  }
  return parseTag(rows[0]);
}

export async function renameTag(id: string, name: LocalizedText): Promise<Tag> {
  if (!id.trim()) {
    throw new Error("Tag id is required");
  }
  if (!name.en.trim()) {
    throw new Error("English category name is required");
  }
  await ensureTagSchema();
  const sql = getSql();
  const current = (await sql`
    SELECT id, slug, kind, name
    FROM tags
    WHERE id = ${id}
  `) as TagRow[];
  if (!current[0]) {
    throw new Error("Tag was not found");
  }
  const tag = parseTag(current[0]);
  const siblings = (await listTags(tag.kind)).filter((item) => item.id !== tag.id);
  const slug = uniqueSlug(
    slugFromTitle(name.en),
    siblings.map((item) => item.slug),
  );
  const nextName = localized(name.en.trim(), name.ru);
  const rows = (await sql`
    UPDATE tags
    SET
      slug = ${slug},
      name = ${JSON.stringify(nextName)}::jsonb
    WHERE id = ${id}
    RETURNING id, slug, kind, name
  `) as TagRow[];
  if (!rows[0]) {
    throw new Error("Tag rename returned no row");
  }
  return parseTag(rows[0]);
}

export async function deleteTag(id: string): Promise<void> {
  if (!id.trim()) {
    throw new Error("Tag id is required");
  }
  await ensureTagSchema();
  const sql = getSql();
  await sql`
    DELETE FROM book_tags
    WHERE tag_id = ${id}
  `;
  const rows = (await sql`
    DELETE FROM tags
    WHERE id = ${id}
    RETURNING id
  `) as { id: string }[];
  if (!rows[0]) {
    throw new Error("Tag was not found");
  }
}

export async function setBookCategories(
  bookId: string,
  categoryIds: string[],
): Promise<string[]> {
  await ensureTagSchema();
  const sql = getSql();
  const tags = await listTags("book");
  const allowed = new Set(tags.map((tag) => tag.id));
  const nextIds = categoryIds.filter((id) => allowed.has(id));
  await sql`
    DELETE FROM book_tags
    WHERE book_id = ${bookId}
  `;
  for (const tagId of nextIds) {
    await sql`
      INSERT INTO book_tags (book_id, tag_id)
      VALUES (${bookId}, ${tagId})
    `;
  }
  return nextIds;
}
