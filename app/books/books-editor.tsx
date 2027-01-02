"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Book } from "@/lib/api";
import {
  BOOK_STATUSES,
  BOOK_STATUS_LABELS,
  MONTH_LABELS,
  parseBookLink,
  parseRating,
  parseReadMonth,
  parseReadYear,
  type BookStatus,
} from "@/lib/books";
import type { Tag } from "@/lib/tags";
import { localized, pickText } from "@/lib/text";
import { OwnerRail } from "../owner-rail";
import { SiteLayout } from "../site-layout";
import { SiteNav } from "../site-nav";

type SessionState = {
  authenticated: boolean;
};

type BookDraft = {
  id: string | null;
  title: string;
  authors: string;
  link: string;
  genre: string;
  status: BookStatus;
  rating: string;
  readYear: string;
  readMonth: string;
  categoryIds: string[];
  description: string;
  review: string;
};

const loggedOut: SessionState = {
  authenticated: false,
};

function emptyDraft(): BookDraft {
  return {
    id: null,
    title: "",
    authors: "",
    link: "",
    genre: "",
    status: "want",
    rating: "",
    readYear: "",
    readMonth: "",
    categoryIds: [],
    description: "",
    review: "",
  };
}

function draftFromBook(book: Book): BookDraft {
  return {
    id: book.id,
    title: pickText(book.title, "en"),
    authors: pickText(book.authors, "en"),
    link: book.link,
    genre: pickText(book.genre, "en"),
    status: book.status,
    rating: book.rating === null ? "" : String(book.rating),
    readYear: book.readYear === null ? "" : String(book.readYear),
    readMonth: book.readMonth === null ? "" : String(book.readMonth),
    categoryIds: [...book.categoryIds],
    description: pickText(book.description, "en"),
    review: pickText(book.review, "en"),
  };
}

function optionalNumber(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  const parsed = Number(trimmed);
  if (!Number.isInteger(parsed)) {
    throw new Error("Enter a whole number");
  }
  return parsed;
}

async function readSession(): Promise<SessionState> {
  const response = await fetch("/api/auth/session");
  if (!response.ok) {
    return loggedOut;
  }
  return (await response.json()) as SessionState;
}

async function readBooks(): Promise<Book[]> {
  const response = await fetch("/api/books");
  if (!response.ok) {
    return [];
  }
  const body = (await response.json()) as { books: Book[] };
  return body.books;
}

async function readTags(): Promise<Tag[]> {
  const response = await fetch("/api/tags");
  if (!response.ok) {
    return [];
  }
  const body = (await response.json()) as { tags: Tag[] };
  return body.tags;
}

export function BooksEditor({
  books: initialBooks,
  tags: initialTags,
}: {
  books: Book[];
  tags: Tag[];
}) {
  const router = useRouter();
  const [books, setBooks] = useState(initialBooks);
  const [tags, setTags] = useState(initialTags);
  const [session, setSession] = useState<SessionState>(loggedOut);
  const [draft, setDraft] = useState<BookDraft | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [inlineCategory, setInlineCategory] = useState("");
  const [saving, setSaving] = useState(false);
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [fieldError, setFieldError] = useState("");
  const savingRef = useRef(false);
  const creatingCategoryRef = useRef(false);
  const titleField = useRef<HTMLInputElement>(null);

  useEffect(() => {
    async function syncSession() {
      const next = await readSession();
      setSession(next);
      if (next.authenticated) {
        setBooks(await readBooks());
        setTags(await readTags());
      } else {
        setDraft(null);
        setRenaming(null);
      }
    }
    void syncSession();
    window.addEventListener("grch-session", syncSession);
    return () => {
      window.removeEventListener("grch-session", syncSession);
    };
  }, []);

  const editingId = draft?.id ?? null;
  const editorOpen = draft !== null;

  useEffect(() => {
    if (editorOpen) {
      titleField.current?.focus();
    }
  }, [editorOpen, editingId]);

  function categoryNames(book: Book): string {
    return tags
      .filter((tag) => book.categoryIds.includes(tag.id))
      .map((tag) => pickText(tag.name, "en"))
      .join(", ");
  }

  function openAdd() {
    setDraft(emptyDraft());
    setFieldError("");
    setStatus("");
    setInlineCategory("");
  }

  function openEdit(book: Book) {
    setDraft(draftFromBook(book));
    setFieldError("");
    setStatus("");
    setInlineCategory("");
  }

  function closeEditor() {
    if (savingRef.current) {
      return;
    }
    setDraft(null);
    setFieldError("");
    setInlineCategory("");
  }

  async function saveDraft() {
    if (!draft || savingRef.current) {
      return;
    }
    const title = draft.title.trim();
    const authors = draft.authors.trim();
    if (!title) {
      setFieldError("Enter a title.");
      titleField.current?.focus();
      return;
    }
    if (!authors) {
      setFieldError("Enter an author.");
      return;
    }
    let rating: number | null;
    let readYear: number | null;
    let readMonth: number | null;
    let link: string;
    try {
      rating = parseRating(optionalNumber(draft.rating));
      readYear = parseReadYear(optionalNumber(draft.readYear));
      readMonth = parseReadMonth(optionalNumber(draft.readMonth));
      link = parseBookLink(draft.link);
    } catch (error: unknown) {
      setFieldError(error instanceof Error ? error.message : "Check the fields.");
      return;
    }
    savingRef.current = true;
    setSaving(true);
    setFieldError("");
    setStatus("Saving");
    try {
      let id = draft.id;
      if (!id) {
        const created = await fetch("/api/books", { method: "POST" });
        if (!created.ok) {
          setStatus("Could not add the book.");
          return;
        }
        const body = (await created.json()) as { book: Book };
        id = body.book.id;
        setBooks((current) => [...current, body.book]);
      }
      const response = await fetch("/api/books", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id,
          title: localized(title),
          authors: localized(authors),
          status: draft.status,
          genre: localized(draft.genre.trim()),
          categoryIds: draft.categoryIds,
          rating,
          readYear,
          readMonth,
          description: localized(draft.description.trim()),
          review: localized(draft.review.trim()),
          link,
        }),
      });
      if (!response.ok) {
        const body = (await response.json()) as { error?: string };
        setStatus(body.error ?? "Could not save the book.");
        return;
      }
      const body = (await response.json()) as { book: Book };
      setBooks((current) => {
        const exists = current.some((item) => item.id === body.book.id);
        if (!exists) {
          return [...current, body.book];
        }
        return current.map((item) =>
          item.id === body.book.id ? body.book : item,
        );
      });
      setDraft(null);
      setStatus("Saved");
      router.refresh();
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  async function createCategory(name: string, assignToDraft: boolean) {
    const trimmed = name.trim();
    if (!trimmed || creatingCategoryRef.current) {
      return;
    }
    creatingCategoryRef.current = true;
    setCreatingCategory(true);
    try {
      const response = await fetch("/api/tags", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: "book", name: localized(trimmed) }),
      });
      if (!response.ok) {
        setStatus("Could not create the category.");
        return;
      }
      const body = (await response.json()) as { tag: Tag };
      setTags((current) =>
        current.some((tag) => tag.id === body.tag.id)
          ? current
          : [...current, body.tag],
      );
      if (assignToDraft) {
        setDraft((current) =>
          current && !current.categoryIds.includes(body.tag.id)
            ? { ...current, categoryIds: [...current.categoryIds, body.tag.id] }
            : current,
        );
        setInlineCategory("");
      } else {
        setNewCategory("");
      }
      setStatus("");
    } finally {
      creatingCategoryRef.current = false;
      setCreatingCategory(false);
    }
  }

  async function saveRename(tag: Tag) {
    const name = renameDraft.trim();
    if (!name) {
      setStatus("Enter a category name.");
      return;
    }
    const response = await fetch("/api/tags", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: tag.id, name: localized(name) }),
    });
    if (!response.ok) {
      setStatus("Could not rename the category.");
      return;
    }
    const body = (await response.json()) as { tag: Tag };
    setTags((current) =>
      current.map((item) => (item.id === body.tag.id ? body.tag : item)),
    );
    setRenaming(null);
    setStatus("");
  }

  async function removeCategory(tag: Tag) {
    if (confirmingDelete !== tag.id) {
      setConfirmingDelete(tag.id);
      return;
    }
    const response = await fetch("/api/tags", {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: tag.id }),
    });
    if (!response.ok) {
      setStatus("Could not delete the category.");
      return;
    }
    setTags((current) => current.filter((item) => item.id !== tag.id));
    setBooks((current) =>
      current.map((book) => ({
        ...book,
        categoryIds: book.categoryIds.filter((id) => id !== tag.id),
      })),
    );
    setDraft((current) =>
      current
        ? {
            ...current,
            categoryIds: current.categoryIds.filter((id) => id !== tag.id),
          }
        : current,
    );
    setConfirmingDelete(null);
    setStatus("");
  }

  const categoryTools = session.authenticated ? (
    <section className="gr-custom-category-panel">
      <h2 className="gr-custom-section-title">Categories</h2>
      <form
        className="gr-custom-category-form"
        onSubmit={(event) => {
          event.preventDefault();
          void createCategory(newCategory, false);
        }}
      >
        <label className="gr-field">
          <span className="gr-label">New category</span>
          <input
            className="gr-custom-input"
            value={newCategory}
            onChange={(event) => setNewCategory(event.target.value)}
          />
        </label>
        <button
          type="submit"
          className="gr-button-secondary"
          disabled={creatingCategory}
        >
          Create category
        </button>
      </form>
      {tags.length > 0 ? (
        <ul className="gr-custom-category-list">
          {tags.map((tag) => (
            <li key={tag.id} className="gr-custom-category-item">
              {renaming === tag.id ? (
                <form
                  className="gr-custom-rename-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void saveRename(tag);
                  }}
                >
                  <label className="gr-field">
                    <span className="gr-label">Category name</span>
                    <input
                      className="gr-custom-input"
                      value={renameDraft}
                      onChange={(event) => setRenameDraft(event.target.value)}
                      autoFocus
                    />
                  </label>
                  <div className="gr-custom-actions">
                    <button type="submit" className="gr-button-secondary">
                      Save name
                    </button>
                    <button
                      type="button"
                      className="gr-button-secondary"
                      onClick={() => setRenaming(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <p>{pickText(tag.name, "en")}</p>
                  <div className="gr-custom-actions">
                    <button
                      type="button"
                      className="gr-button-secondary"
                      onClick={() => {
                        setRenaming(tag.id);
                        setRenameDraft(pickText(tag.name, "en"));
                        setConfirmingDelete(null);
                      }}
                    >
                      Rename
                    </button>
                    <button
                      type="button"
                      className="gr-button-secondary"
                      onClick={() => void removeCategory(tag)}
                    >
                      {confirmingDelete === tag.id ? "Confirm delete" : "Delete"}
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="gr-meta">No categories yet.</p>
      )}
    </section>
  ) : null;

  const editor = draft ? (
    <form
      className="gr-custom-editor"
      onSubmit={(event) => {
        event.preventDefault();
        void saveDraft();
      }}
    >
      <h2 className="gr-custom-section-title">
        {draft.id ? "Edit book" : "Add a book"}
      </h2>
      <section className="gr-custom-editor-group">
        <h3 className="gr-custom-group-title">Book</h3>
        <label className="gr-field">
          <span className="gr-label">Title</span>
          <input
            ref={titleField}
            className="gr-custom-input"
            value={draft.title}
            onChange={(event) =>
              setDraft({ ...draft, title: event.target.value })
            }
          />
        </label>
        <label className="gr-field">
          <span className="gr-label">Author</span>
          <input
            className="gr-custom-input"
            value={draft.authors}
            onChange={(event) =>
              setDraft({ ...draft, authors: event.target.value })
            }
          />
        </label>
        <label className="gr-field">
          <span className="gr-label">Link</span>
          <input
            className="gr-custom-input"
            inputMode="url"
            value={draft.link}
            onChange={(event) =>
              setDraft({ ...draft, link: event.target.value })
            }
          />
        </label>
        <label className="gr-field">
          <span className="gr-label">Genre</span>
          <input
            className="gr-custom-input"
            value={draft.genre}
            onChange={(event) =>
              setDraft({ ...draft, genre: event.target.value })
            }
          />
        </label>
      </section>
      <section className="gr-custom-editor-group">
        <h3 className="gr-custom-group-title">Reading</h3>
        <label className="gr-field">
          <span className="gr-label">Status</span>
          <select
            className="gr-custom-input"
            value={draft.status}
            onChange={(event) =>
              setDraft({
                ...draft,
                status: event.target.value as BookStatus,
              })
            }
          >
            {BOOK_STATUSES.map((value) => (
              <option key={value} value={value}>
                {BOOK_STATUS_LABELS[value]}
              </option>
            ))}
          </select>
        </label>
        <label className="gr-field">
          <span className="gr-label">Rating</span>
          <select
            className="gr-custom-input"
            value={draft.rating}
            onChange={(event) =>
              setDraft({ ...draft, rating: event.target.value })
            }
          >
            <option value="">No rating</option>
            {[1, 2, 3, 4, 5].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        <div className="gr-custom-read-when">
          <label className="gr-field">
            <span className="gr-label">Year read</span>
            <input
              className="gr-custom-input"
              inputMode="numeric"
              value={draft.readYear}
              onChange={(event) =>
                setDraft({ ...draft, readYear: event.target.value })
              }
            />
          </label>
          <label className="gr-field">
            <span className="gr-label">Month read</span>
            <select
              className="gr-custom-input"
              value={draft.readMonth}
              onChange={(event) =>
                setDraft({ ...draft, readMonth: event.target.value })
              }
            >
              <option value="">No month</option>
              {MONTH_LABELS.map((label, index) => (
                <option key={label} value={index + 1}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>
      <section className="gr-custom-editor-group">
        <h3 className="gr-custom-group-title">Categories</h3>
        {tags.length === 0 ? (
          <p className="gr-meta">Create a category to assign it.</p>
        ) : (
          <ul className="gr-custom-assign">
            {tags.map((tag) => {
              const assigned = draft.categoryIds.includes(tag.id);
              return (
                <li key={tag.id}>
                  <label className="gr-custom-check">
                    <input
                      type="checkbox"
                      checked={assigned}
                      onChange={() =>
                        setDraft({
                          ...draft,
                          categoryIds: assigned
                            ? draft.categoryIds.filter((id) => id !== tag.id)
                            : [...draft.categoryIds, tag.id],
                        })
                      }
                    />
                    <span>{pickText(tag.name, "en")}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
        <div className="gr-custom-inline-create">
          <label className="gr-field">
            <span className="gr-label">New category</span>
            <input
              className="gr-custom-input"
              value={inlineCategory}
              onChange={(event) => setInlineCategory(event.target.value)}
            />
          </label>
          <button
            type="button"
            className="gr-button-secondary"
            disabled={creatingCategory}
            onClick={() => void createCategory(inlineCategory, true)}
          >
            Create category
          </button>
        </div>
      </section>
      <section className="gr-custom-editor-group">
        <h3 className="gr-custom-group-title">Notes</h3>
        <label className="gr-field">
          <span className="gr-label">Description</span>
          <textarea
            className="gr-custom-input gr-custom-textarea"
            rows={4}
            value={draft.description}
            onChange={(event) =>
              setDraft({ ...draft, description: event.target.value })
            }
          />
        </label>
        <label className="gr-field">
          <span className="gr-label">Review</span>
          <textarea
            className="gr-custom-input gr-custom-textarea"
            rows={4}
            value={draft.review}
            onChange={(event) =>
              setDraft({ ...draft, review: event.target.value })
            }
          />
        </label>
      </section>
      {fieldError ? (
        <p className="gr-error" role="alert">
          {fieldError}
        </p>
      ) : null}
      <div className="gr-custom-actions">
        <button
          type="submit"
          className="gr-button-primary"
          disabled={saving}
        >
          {saving ? "Saving" : "Save"}
        </button>
        <button
          type="button"
          className="gr-button-secondary"
          disabled={saving}
          onClick={closeEditor}
        >
          Cancel
        </button>
      </div>
    </form>
  ) : null;

  return (
    <SiteLayout rail={<SiteNav current="/books" />} railEnd={<OwnerRail />}>
      <div className="gr-custom-books">
        <h1 className="gr-title">Books</h1>
        {session.authenticated && !draft ? (
          <button
            type="button"
            className="gr-button-secondary"
            onClick={openAdd}
          >
            Add a book
          </button>
        ) : null}
        {editor}
        {status ? (
          <p className="gr-status" role="status">
            {status}
          </p>
        ) : null}
        {!draft ? (
          <ul className="gr-custom-book-list">
            {books.map((book) => (
              <li key={book.id} className="gr-custom-book">
                <div className="gr-custom-book-row">
                  <div className="gr-custom-book-copy">
                    <p className="gr-custom-book-title">
                      {pickText(book.title, "en")}
                    </p>
                    <p className="gr-meta">{pickText(book.authors, "en")}</p>
                    <p className="gr-meta">{BOOK_STATUS_LABELS[book.status]}</p>
                    {!session.authenticated && pickText(book.genre, "en") ? (
                      <p className="gr-meta">{pickText(book.genre, "en")}</p>
                    ) : null}
                    {!session.authenticated && categoryNames(book) ? (
                      <p className="gr-meta">{categoryNames(book)}</p>
                    ) : null}
                    {!session.authenticated && book.rating ? (
                      <p className="gr-meta">{book.rating}</p>
                    ) : null}
                    {!session.authenticated &&
                    (book.readYear || book.readMonth) ? (
                      <p className="gr-meta">
                        {[
                          book.readMonth ? MONTH_LABELS[book.readMonth - 1] : "",
                          book.readYear ?? "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                      </p>
                    ) : null}
                    {!session.authenticated &&
                    pickText(book.description, "en") ? (
                      <p>{pickText(book.description, "en")}</p>
                    ) : null}
                    {!session.authenticated && pickText(book.review, "en") ? (
                      <p>{pickText(book.review, "en")}</p>
                    ) : null}
                    {!session.authenticated && book.link ? (
                      <p className="gr-meta">
                        <a href={book.link}>{book.link}</a>
                      </p>
                    ) : null}
                  </div>
                  {session.authenticated ? (
                    <button
                      type="button"
                      className="gr-button-secondary"
                      onClick={() => openEdit(book)}
                    >
                      Edit
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        ) : null}
        {!draft ? categoryTools : null}
      </div>
    </SiteLayout>
  );
}
