"use client";

import { startAuthentication, startRegistration } from "@simplewebauthn/browser";
import type {
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";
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
import { localized, pickText, type LocalizedText } from "@/lib/text";
import { SiteLayout } from "../site-layout";
import { SiteNav } from "../site-nav";

type SessionState = {
  authenticated: boolean;
  password: boolean;
  passkey: boolean;
  setup: boolean;
};

type TextField =
  | "title"
  | "authors"
  | "genre"
  | "description"
  | "review"
  | "link";

type NumberField = "rating" | "readYear" | "readMonth";

const loggedOut: SessionState = {
  authenticated: false,
  password: false,
  passkey: false,
  setup: false,
};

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

function fieldText(book: Book, field: TextField): string {
  if (field === "link") {
    return book.link;
  }
  return pickText(book[field], "en");
}

function withText(book: Book, field: TextField, value: string): Book {
  if (field === "link") {
    return { ...book, link: value };
  }
  const next: LocalizedText = { ...book[field], en: value };
  return { ...book, [field]: next };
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
  const [sessionReady, setSessionReady] = useState(false);
  const [editing, setEditing] = useState<{
    id: string;
    field: TextField;
  } | null>(null);
  const [draft, setDraft] = useState("");
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [adding, setAdding] = useState(false);
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState<string | null>(null);
  const [setupCode, setSetupCode] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("");
  const editField = useRef<HTMLTextAreaElement>(null);
  const booksRef = useRef(books);
  const saveChain = useRef(Promise.resolve(true));
  const addingRef = useRef(false);
  const creatingCategoryRef = useRef(false);

  function replaceBooks(next: Book[]) {
    booksRef.current = next;
    setBooks(next);
  }

  useEffect(() => {
    const field = editField.current;
    if (!field) {
      return;
    }
    field.style.height = "auto";
    field.style.height = `${field.scrollHeight}px`;
  }, [draft, editing, renameDraft, renaming]);

  useEffect(() => {
    void readSession().then(async (next) => {
      setSession(next);
      setSessionReady(true);
      if (next.authenticated) {
        replaceBooks(await readBooks());
        setTags(await readTags());
      }
    });
  }, []);

  async function refreshSession() {
    const next = await readSession();
    setSession(next);
    setSessionReady(true);
    if (next.authenticated) {
      replaceBooks(await readBooks());
      setTags(await readTags());
    }
    router.refresh();
  }

  async function completeSetup() {
    setStatus("");
    const response = await fetch("/api/auth/setup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: setupCode, password }),
    });
    if (response.status === 429) {
      setStatus("Too many attempts. Try again later.");
      return;
    }
    if (!response.ok) {
      setStatus("Setup was not accepted.");
      return;
    }
    setSetupCode("");
    setPassword("");
    await refreshSession();
  }

  async function loginWithPassword() {
    setStatus("");
    const response = await fetch("/api/auth/password", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (response.status === 429) {
      setStatus("Too many attempts. Try again later.");
      return;
    }
    if (!response.ok) {
      setStatus("Password login failed.");
      return;
    }
    setPassword("");
    await refreshSession();
  }

  async function loginWithPasskey() {
    setStatus("");
    if (!session.passkey) {
      setStatus("Log in with the password, then save a passkey.");
      return;
    }
    const optionsResponse = await fetch("/api/auth/passkey/login/options", {
      method: "POST",
    });
    if (!optionsResponse.ok) {
      setStatus("Passkey login is unavailable. Use the password.");
      return;
    }
    const optionsJSON =
      (await optionsResponse.json()) as PublicKeyCredentialRequestOptionsJSON;
    try {
      const assertion = await startAuthentication({ optionsJSON });
      const verifyResponse = await fetch("/api/auth/passkey/login/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(assertion),
      });
      if (verifyResponse.status === 429) {
        setStatus("Too many attempts. Try again later.");
        return;
      }
      if (!verifyResponse.ok) {
        setStatus("Passkey login failed.");
        return;
      }
      await refreshSession();
    } catch {
      setStatus("Passkey login was cancelled.");
    }
  }

  async function savePasskey() {
    setStatus("");
    const optionsResponse = await fetch("/api/auth/passkey/register/options", {
      method: "POST",
    });
    if (!optionsResponse.ok) {
      setStatus("Could not start passkey setup.");
      return;
    }
    const optionsJSON =
      (await optionsResponse.json()) as PublicKeyCredentialCreationOptionsJSON;
    try {
      const attestation = await startRegistration({ optionsJSON });
      const verifyResponse = await fetch("/api/auth/passkey/register/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(attestation),
      });
      if (!verifyResponse.ok) {
        setStatus("Could not save the passkey.");
        return;
      }
      setStatus("Passkey saved.");
      await refreshSession();
    } catch {
      setStatus("Passkey setup was cancelled.");
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setEditing(null);
    setRenaming(null);
    setSession({
      authenticated: false,
      password: session.password,
      passkey: session.passkey,
      setup: false,
    });
    setStatus("");
    router.refresh();
  }

  async function saveBook(next: Book) {
    const response = await fetch("/api/books", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(next),
    });
    if (!response.ok) {
      const body = (await response.json()) as { error?: string };
      setStatus(body.error ?? "Could not save the book.");
      return false;
    }
    const body = (await response.json()) as { book: Book };
    replaceBooks(
      booksRef.current.map((item) =>
        item.id === body.book.id ? body.book : item,
      ),
    );
    setStatus("");
    router.refresh();
    return true;
  }

  async function saveBookPatch(id: string, patch: (book: Book) => Book) {
    const run = async () => {
      const current = booksRef.current.find((item) => item.id === id);
      if (!current) {
        return false;
      }
      return saveBook(patch(current));
    };
    const pending = saveChain.current.then(run, run);
    saveChain.current = pending.then(
      () => true,
      () => true,
    );
    return pending;
  }

  async function addBook() {
    if (addingRef.current) {
      return;
    }
    addingRef.current = true;
    setAdding(true);
    setStatus("");
    try {
      const response = await fetch("/api/books", { method: "POST" });
      if (!response.ok) {
        setStatus("Could not add the book.");
        return;
      }
      const body = (await response.json()) as { book: Book };
      replaceBooks(
        [...booksRef.current, body.book].sort((left, right) =>
          left.slug.localeCompare(right.slug),
        ),
      );
      setEditing({ id: body.book.id, field: "title" });
      setDraft(pickText(body.book.title, "en"));
      router.refresh();
    } finally {
      addingRef.current = false;
      setAdding(false);
    }
  }

  function beginEdit(book: Book, field: TextField) {
    if (!session.authenticated) {
      return;
    }
    setEditing({ id: book.id, field });
    setDraft(fieldText(book, field));
  }

  async function saveEdit(book: Book) {
    if (!editing || editing.id !== book.id) {
      return;
    }
    const field = editing.field;
    const nextValue = draft.trim();
    if ((field === "title" || field === "authors") && !nextValue) {
      setStatus("Text cannot be empty.");
      return;
    }
    let stored = nextValue;
    if (field === "link") {
      try {
        stored = parseBookLink(nextValue);
      } catch {
        setStatus("Link must be a URL.");
        return;
      }
    }
    const saved = await saveBookPatch(book.id, (current) =>
      withText(current, field, stored),
    );
    if (saved) {
      setEditing((current) =>
        current?.id === book.id && current.field === field ? null : current,
      );
    }
  }

  async function saveStatus(book: Book, nextStatus: BookStatus) {
    await saveBookPatch(book.id, (current) => ({
      ...current,
      status: nextStatus,
    }));
  }

  async function saveNumber(book: Book, field: NumberField, raw: string) {
    try {
      const parsed =
        field === "rating"
          ? parseRating(raw === "" ? null : Number(raw))
          : field === "readYear"
            ? parseReadYear(raw === "" ? null : Number(raw))
            : parseReadMonth(raw === "" ? null : Number(raw));
      await saveBookPatch(book.id, (current) => ({
        ...current,
        [field]: parsed,
      }));
    } catch (error: unknown) {
      setStatus(error instanceof Error ? error.message : "Could not save the book.");
    }
  }

  async function toggleCategory(book: Book, tagId: string) {
    await saveBookPatch(book.id, (current) => ({
      ...current,
      categoryIds: current.categoryIds.includes(tagId)
        ? current.categoryIds.filter((id) => id !== tagId)
        : [...current.categoryIds, tagId],
    }));
  }

  async function createCategory() {
    if (creatingCategoryRef.current) {
      return;
    }
    creatingCategoryRef.current = true;
    const name = newCategory.trim();
    if (!name) {
      setStatus("Category name cannot be empty.");
      return;
    }
    setCreatingCategory(true);
    try {
      const response = await fetch("/api/tags", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: "book", name: localized(name) }),
      });
      if (!response.ok) {
        setStatus("Could not create the category.");
        return;
      }
      const body = (await response.json()) as { tag: Tag };
      setTags((current) =>
        [...current, body.tag].sort((left, right) =>
          left.slug.localeCompare(right.slug),
        ),
      );
      setNewCategory("");
      setStatus("");
      router.refresh();
    } finally {
      creatingCategoryRef.current = false;
      setCreatingCategory(false);
    }
  }

  async function saveRename(tag: Tag) {
    const name = renameDraft.trim();
    if (!name) {
      setStatus("Category name cannot be empty.");
      return;
    }
    const response = await fetch("/api/tags", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        id: tag.id,
        name: { ...tag.name, en: name },
      }),
    });
    if (!response.ok) {
      setStatus("Could not rename the category.");
      return;
    }
    const body = (await response.json()) as { tag: Tag };
    setTags((current) =>
      current
        .map((item) => (item.id === body.tag.id ? body.tag : item))
        .sort((left, right) => left.slug.localeCompare(right.slug)),
    );
    setRenaming(null);
    setStatus("");
    router.refresh();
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
    setConfirmingDelete(null);
    setTags((current) => current.filter((item) => item.id !== tag.id));
    replaceBooks(
      booksRef.current.map((book) => ({
        ...book,
        categoryIds: book.categoryIds.filter((id) => id !== tag.id),
      })),
    );
    setStatus("");
    router.refresh();
  }

  function categoryNames(book: Book): string {
    return tags
      .filter((tag) => book.categoryIds.includes(tag.id))
      .map((tag) => pickText(tag.name, "en"))
      .join(", ");
  }

  const auth = (
    <div className="gr-custom-auth">
      {!sessionReady ? null : session.authenticated ? (
        <>
          <button
            type="button"
            className="gr-button-quiet"
            onClick={() => void savePasskey()}
          >
            Save a passkey
          </button>
          <button
            type="button"
            className="gr-button-quiet"
            onClick={() => void logout()}
          >
            Log out
          </button>
        </>
      ) : session.setup ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void completeSetup();
          }}
        >
          <label className="gr-field">
            <span className="gr-label">Setup code</span>
            <input
              autoComplete="one-time-code"
              value={setupCode}
              onChange={(event) => setSetupCode(event.target.value)}
            />
          </label>
          <label className="gr-field">
            <span className="gr-label">New password, at least 10 characters</span>
            <input
              type="password"
              autoComplete="new-password"
              minLength={10}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          <button type="submit" className="gr-button-quiet">
            Set password
          </button>
        </form>
      ) : session.password ? (
        <>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void loginWithPassword();
            }}
          >
            <label className="gr-field">
              <span className="gr-label">Password</span>
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            <button type="submit" className="gr-button-quiet">
              Log in
            </button>
          </form>
          {session.passkey ? (
            <button
              type="button"
              className="gr-button-quiet"
              onClick={() => void loginWithPasskey()}
            >
              Log in with a passkey
            </button>
          ) : null}
        </>
      ) : (
        <span className="gr-meta">Login is not configured</span>
      )}
      <p className="gr-status" role="status">
        {status}
      </p>
    </div>
  );

  const addBookButton = session.authenticated ? (
    <button
      type="button"
      className="gr-button-quiet"
      disabled={adding}
      onClick={() => void addBook()}
    >
      Add a book
    </button>
  ) : null;

  const categoryTools = session.authenticated ? (
    <div className="gr-custom-book-tools">
      <form
        className="gr-custom-category-form"
        onSubmit={(event) => {
          event.preventDefault();
          void createCategory();
        }}
      >
        <label className="gr-field">
          <span className="gr-label">New category</span>
          <input
            value={newCategory}
            onChange={(event) => setNewCategory(event.target.value)}
          />
        </label>
        <button
          type="submit"
          className="gr-button-quiet"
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
                <textarea
                  ref={editField}
                  aria-label="Category name"
                  className="gr-custom-edit-field gr-meta"
                  rows={1}
                  value={renameDraft}
                  onChange={(event) => setRenameDraft(event.target.value)}
                  onFocus={(event) => event.currentTarget.select()}
                  onBlur={() => void saveRename(tag)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      event.currentTarget.blur();
                    }
                    if (event.key === "Escape") {
                      setRenaming(null);
                    }
                  }}
                  autoFocus
                />
              ) : (
                <button
                  type="button"
                  className="gr-custom-edit gr-meta"
                  onClick={() => {
                    setRenaming(tag.id);
                    setRenameDraft(pickText(tag.name, "en"));
                    setConfirmingDelete(null);
                  }}
                >
                  {pickText(tag.name, "en")}
                </button>
              )}
              <button
                type="button"
                className="gr-button-quiet"
                onClick={() => void removeCategory(tag)}
              >
                {confirmingDelete === tag.id ? "Confirm delete" : "Delete"}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  ) : null;

  return (
    <SiteLayout
      rail={<SiteNav current="/books" />}
      railEnd={auth}
    >
      <div className="gr-custom-books">
        <h1 className="gr-title">Books</h1>
        {addBookButton}
        <ul>
          {books.map((book) => (
            <li key={book.id} className="gr-custom-book">
              {editing?.id === book.id && editing.field === "title" ? (
                <textarea
                  ref={editField}
                  aria-label="Book title"
                  className="gr-custom-edit-field gr-custom-book-title"
                  rows={1}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onFocus={(event) => event.currentTarget.select()}
                  onBlur={() => void saveEdit(book)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      event.currentTarget.blur();
                    }
                    if (event.key === "Escape") {
                      setEditing(null);
                    }
                  }}
                  autoFocus
                />
              ) : session.authenticated ? (
                <button
                  type="button"
                  className="gr-custom-edit gr-custom-book-title"
                  onClick={() => beginEdit(book, "title")}
                >
                  {pickText(book.title, "en")}
                </button>
              ) : (
                <p className="gr-custom-book-title">{pickText(book.title, "en")}</p>
              )}
              {editing?.id === book.id && editing.field === "authors" ? (
                <textarea
                  ref={editField}
                  aria-label="Book author"
                  className="gr-custom-edit-field gr-meta"
                  rows={1}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onFocus={(event) => event.currentTarget.select()}
                  onBlur={() => void saveEdit(book)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      event.currentTarget.blur();
                    }
                    if (event.key === "Escape") {
                      setEditing(null);
                    }
                  }}
                  autoFocus
                />
              ) : session.authenticated ? (
                <button
                  type="button"
                  className="gr-custom-edit gr-meta"
                  onClick={() => beginEdit(book, "authors")}
                >
                  {pickText(book.authors, "en")}
                </button>
              ) : (
                <p className="gr-meta">{pickText(book.authors, "en")}</p>
              )}
              {session.authenticated ? (
                <label className="gr-custom-book-field">
                  <span className="gr-label">Status</span>
                  <select
                    className="gr-custom-select"
                    value={book.status}
                    onChange={(event) =>
                      void saveStatus(book, event.target.value as BookStatus)
                    }
                  >
                    {BOOK_STATUSES.map((value) => (
                      <option key={value} value={value}>
                        {BOOK_STATUS_LABELS[value]}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <p className="gr-meta">{BOOK_STATUS_LABELS[book.status]}</p>
              )}
              {editing?.id === book.id && editing.field === "genre" ? (
                <textarea
                  ref={editField}
                  aria-label="Book genre"
                  className="gr-custom-edit-field gr-meta"
                  rows={1}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onFocus={(event) => event.currentTarget.select()}
                  onBlur={() => void saveEdit(book)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      event.currentTarget.blur();
                    }
                    if (event.key === "Escape") {
                      setEditing(null);
                    }
                  }}
                  autoFocus
                />
              ) : session.authenticated ? (
                <button
                  type="button"
                  className="gr-custom-edit gr-meta"
                  onClick={() => beginEdit(book, "genre")}
                >
                  {pickText(book.genre, "en") || "Add genre"}
                </button>
              ) : pickText(book.genre, "en") ? (
                <p className="gr-meta">{pickText(book.genre, "en")}</p>
              ) : null}
              {session.authenticated ? (
                <div className="gr-custom-book-field">
                  <span className="gr-label">Categories</span>
                  {tags.length === 0 ? (
                    <p className="gr-meta">Create a category to assign it.</p>
                  ) : (
                    <div className="gr-custom-assign">
                      {tags.map((tag) => {
                        const assigned = book.categoryIds.includes(tag.id);
                        return (
                          <button
                            key={tag.id}
                            type="button"
                            className="gr-custom-edit gr-meta"
                            aria-pressed={assigned}
                            onClick={() => void toggleCategory(book, tag.id)}
                          >
                            {assigned
                              ? pickText(tag.name, "en")
                              : `Add ${pickText(tag.name, "en")}`}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : categoryNames(book) ? (
                <p className="gr-meta">{categoryNames(book)}</p>
              ) : null}
              {session.authenticated ? (
                <label className="gr-custom-book-field">
                  <span className="gr-label">Rating</span>
                  <select
                    className="gr-custom-select"
                    value={book.rating ?? ""}
                    onChange={(event) =>
                      void saveNumber(book, "rating", event.target.value)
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
              ) : book.rating ? (
                <p className="gr-meta">{book.rating}</p>
              ) : null}
              {session.authenticated ? (
                <div className="gr-custom-read-when">
                  <label className="gr-custom-book-field">
                    <span className="gr-label">Year read</span>
                    <input
                      key={`${book.id}-${book.readYear ?? ""}`}
                      className="gr-custom-number"
                      inputMode="numeric"
                      defaultValue={book.readYear ?? ""}
                      onBlur={(event) =>
                        void saveNumber(book, "readYear", event.target.value)
                      }
                    />
                  </label>
                  <label className="gr-custom-book-field">
                    <span className="gr-label">Month read</span>
                    <select
                      className="gr-custom-select"
                      value={book.readMonth ?? ""}
                      onChange={(event) =>
                        void saveNumber(book, "readMonth", event.target.value)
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
              ) : book.readYear || book.readMonth ? (
                <p className="gr-meta">
                  {[
                    book.readMonth ? MONTH_LABELS[book.readMonth - 1] : "",
                    book.readYear ?? "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                </p>
              ) : null}
              {editing?.id === book.id && editing.field === "description" ? (
                <textarea
                  ref={editField}
                  aria-label="Book description"
                  className="gr-custom-edit-field"
                  rows={1}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onFocus={(event) => event.currentTarget.select()}
                  onBlur={() => void saveEdit(book)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      setEditing(null);
                    }
                  }}
                  autoFocus
                />
              ) : session.authenticated ? (
                <button
                  type="button"
                  className="gr-custom-edit"
                  onClick={() => beginEdit(book, "description")}
                >
                  {pickText(book.description, "en") || "Add description"}
                </button>
              ) : pickText(book.description, "en") ? (
                <p>{pickText(book.description, "en")}</p>
              ) : null}
              {editing?.id === book.id && editing.field === "review" ? (
                <textarea
                  ref={editField}
                  aria-label="Book review"
                  className="gr-custom-edit-field"
                  rows={1}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onFocus={(event) => event.currentTarget.select()}
                  onBlur={() => void saveEdit(book)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      setEditing(null);
                    }
                  }}
                  autoFocus
                />
              ) : session.authenticated ? (
                <button
                  type="button"
                  className="gr-custom-edit"
                  onClick={() => beginEdit(book, "review")}
                >
                  {pickText(book.review, "en") || "Add review"}
                </button>
              ) : pickText(book.review, "en") ? (
                <p>{pickText(book.review, "en")}</p>
              ) : null}
              {editing?.id === book.id && editing.field === "link" ? (
                <textarea
                  ref={editField}
                  aria-label="Book link"
                  className="gr-custom-edit-field gr-meta"
                  rows={1}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onFocus={(event) => event.currentTarget.select()}
                  onBlur={() => void saveEdit(book)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      event.currentTarget.blur();
                    }
                    if (event.key === "Escape") {
                      setEditing(null);
                    }
                  }}
                  autoFocus
                />
              ) : session.authenticated ? (
                <button
                  type="button"
                  className="gr-custom-edit gr-meta"
                  onClick={() => beginEdit(book, "link")}
                >
                  {book.link || "Add link"}
                </button>
              ) : book.link ? (
                <p className="gr-meta">
                  <a href={book.link}>{book.link}</a>
                </p>
              ) : null}
            </li>
          ))}
        </ul>
        {categoryTools}
      </div>
    </SiteLayout>
  );
}
