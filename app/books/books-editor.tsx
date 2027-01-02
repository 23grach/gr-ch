"use client";

import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from "react";
import type { Book } from "@/lib/api";
import {
  bookFormErrors,
  EDITOR_STATUS_ORDER,
  firstBookFormError,
  type BookFormErrors,
} from "@/lib/book-form";
import {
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

type FieldName = keyof BookFormErrors;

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

function draftsMatch(left: BookDraft, right: BookDraft): boolean {
  return (
    left.id === right.id &&
    left.title === right.title &&
    left.authors === right.authors &&
    left.link === right.link &&
    left.genre === right.genre &&
    left.status === right.status &&
    left.rating === right.rating &&
    left.readYear === right.readYear &&
    left.readMonth === right.readMonth &&
    left.description === right.description &&
    left.review === right.review &&
    left.categoryIds.length === right.categoryIds.length &&
    left.categoryIds.every((id, index) => id === right.categoryIds[index])
  );
}

function ownerMeta(book: Book): string {
  const parts = [
    pickText(book.authors, "en"),
    BOOK_STATUS_LABELS[book.status],
  ];
  if (book.rating) {
    parts.push(String(book.rating));
  }
  const readWhen = [
    book.readMonth ? MONTH_LABELS[book.readMonth - 1] : "",
    book.readYear ?? "",
  ]
    .filter(Boolean)
    .join(" ");
  if (readWhen) {
    parts.push(readWhen);
  }
  return parts.filter(Boolean).join(" · ");
}

function growTextarea(field: HTMLTextAreaElement) {
  field.style.height = "auto";
  field.style.height = `${field.scrollHeight}px`;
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

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) {
    return null;
  }
  return (
    <p className="gr-error" id={id}>
      <span className="gr-custom-error-mark">!</span>
      {message}
    </p>
  );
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
  const [opened, setOpened] = useState<BookDraft | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [inlineCategory, setInlineCategory] = useState("");
  const [saving, setSaving] = useState(false);
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState<string | null>(null);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  const [status, setStatus] = useState("");
  const [errors, setErrors] = useState<BookFormErrors>({});
  const [saveError, setSaveError] = useState("");
  const [categoryError, setCategoryError] = useState("");
  const [inlineCategoryError, setInlineCategoryError] = useState("");
  const [renameError, setRenameError] = useState("");
  const savingRef = useRef(false);
  const creatingCategoryRef = useRef(false);
  const titleField = useRef<HTMLInputElement>(null);
  const authorField = useRef<HTMLInputElement>(null);
  const linkField = useRef<HTMLInputElement>(null);
  const yearField = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const editButtons = useRef<Record<string, HTMLButtonElement | null>>({});
  const renameButtons = useRef<Record<string, HTMLButtonElement | null>>({});
  const deleteButtons = useRef<Record<string, HTMLButtonElement | null>>({});
  const returnCategoryFocus = useRef<{
    kind: "rename" | "delete";
    id: string;
  } | null>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const returnFocus = useRef<"add" | string | null>(null);
  const savedTimer = useRef<number | null>(null);
  const closeTimer = useRef<number | null>(null);
  const backdropArmed = useRef(false);
  const [closing, setClosing] = useState(false);
  const [sheetBox, setSheetBox] = useState<{
    top: number;
    height: number;
  } | null>(null);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  const editorOpen = draft !== null;
  const dirty = Boolean(draft && opened && !draftsMatch(draft, opened));

  useEffect(() => {
    async function syncSession() {
      const next = await readSession();
      setSession(next);
      if (next.authenticated) {
        setBooks(await readBooks());
        setTags(await readTags());
      } else {
        setDraft(null);
        setOpened(null);
        setRenaming(null);
        setConfirmingDiscard(false);
      }
    }
    void syncSession();
    window.addEventListener("grch-session", syncSession);
    return () => {
      window.removeEventListener("grch-session", syncSession);
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!editorOpen || !dialog) {
      return;
    }
    if (!dialog.open) {
      dialog.showModal();
    }
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    if (coarse) {
      dialog.focus({ preventScroll: true });
    } else {
      titleField.current?.focus({ preventScroll: true });
    }
    const body = dialog.querySelector(".gr-custom-editor");
    if (body instanceof HTMLElement) {
      body.scrollTop = 0;
    }
    for (const field of dialog.querySelectorAll("textarea")) {
      growTextarea(field);
    }
    const previousOverflow = document.body.style.overflow;
    const previousRootOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      document.documentElement.style.overflow = previousRootOverflow;
      if (dialog.open) {
        dialog.close();
      }
    };
  }, [editorOpen]);

  useEffect(() => {
    if (!editorOpen) {
      return;
    }
    function syncSheet() {
      const mobile = window.matchMedia("(max-width: 800px)").matches;
      const viewport = window.visualViewport;
      if (!mobile || !viewport) {
        setSheetBox(null);
        setKeyboardOpen(false);
        return;
      }
      setSheetBox({ top: viewport.offsetTop, height: viewport.height });
      setKeyboardOpen(viewport.height < window.innerHeight - 80);
    }
    const frame = window.requestAnimationFrame(syncSheet);
    window.visualViewport?.addEventListener("resize", syncSheet);
    window.visualViewport?.addEventListener("scroll", syncSheet);
    window.addEventListener("resize", syncSheet);
    return () => {
      window.cancelAnimationFrame(frame);
      window.visualViewport?.removeEventListener("resize", syncSheet);
      window.visualViewport?.removeEventListener("scroll", syncSheet);
      window.removeEventListener("resize", syncSheet);
    };
  }, [editorOpen]);

  useEffect(() => {
    if (editorOpen || !returnFocus.current) {
      return;
    }
    const target = returnFocus.current;
    returnFocus.current = null;
    if (target === "add") {
      addButton.current?.focus({ preventScroll: true });
      return;
    }
    editButtons.current[target]?.focus({ preventScroll: true });
  }, [editorOpen, books]);

  useEffect(() => {
    if (renaming || confirmingDelete || !returnCategoryFocus.current) {
      return;
    }
    const target = returnCategoryFocus.current;
    returnCategoryFocus.current = null;
    if (target.kind === "rename") {
      renameButtons.current[target.id]?.focus({ preventScroll: true });
      return;
    }
    deleteButtons.current[target.id]?.focus({ preventScroll: true });
  }, [renaming, confirmingDelete, tags]);

  useEffect(() => {
    if (!dirty) {
      return;
    }
    function onLeave(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", onLeave);
    return () => {
      window.removeEventListener("beforeunload", onLeave);
    };
  }, [dirty]);

  useEffect(() => {
    return () => {
      if (savedTimer.current) {
        window.clearTimeout(savedTimer.current);
      }
      if (closeTimer.current) {
        window.clearTimeout(closeTimer.current);
      }
    };
  }, []);

  function showSaved() {
    setStatus("Saved");
    if (savedTimer.current) {
      window.clearTimeout(savedTimer.current);
    }
    savedTimer.current = window.setTimeout(() => {
      setStatus("");
    }, 3000);
  }

  function openAdd() {
    const next = emptyDraft();
    setDraft(next);
    setOpened(next);
    setErrors({});
    setSaveError("");
    setStatus("");
    setInlineCategory("");
    setInlineCategoryError("");
    setConfirmingDiscard(false);
    setClosing(false);
    returnFocus.current = "add";
  }

  function openEdit(book: Book) {
    if (savingRef.current) {
      return;
    }
    if (draft && dirty) {
      lastFocus.current = document.activeElement as HTMLElement | null;
      setConfirmingDiscard(true);
      return;
    }
    const next = draftFromBook(book);
    setDraft(next);
    setOpened(next);
    setErrors({});
    setSaveError("");
    setStatus("");
    setInlineCategory("");
    setInlineCategoryError("");
    setConfirmingDiscard(false);
    setClosing(false);
    returnFocus.current = book.id;
  }

  function finishClose() {
    setDraft(null);
    setOpened(null);
    setErrors({});
    setSaveError("");
    setInlineCategory("");
    setInlineCategoryError("");
    setConfirmingDiscard(false);
    setClosing(false);
    setSheetBox(null);
    setKeyboardOpen(false);
    closeTimer.current = null;
  }

  function startClose() {
    if (closing) {
      return;
    }
    setClosing(true);
    closeTimer.current = window.setTimeout(finishClose, 150);
  }

  function closeEditor() {
    if (savingRef.current || closing) {
      return;
    }
    startClose();
  }

  function requestClose() {
    if (savingRef.current || closing) {
      return;
    }
    if (confirmingDiscard) {
      setConfirmingDiscard(false);
      lastFocus.current?.focus();
      return;
    }
    if (dirty) {
      lastFocus.current = document.activeElement as HTMLElement | null;
      setConfirmingDiscard(true);
      return;
    }
    closeEditor();
  }

  function keepEditing() {
    setConfirmingDiscard(false);
    lastFocus.current?.focus();
  }

  function markInvalid(field: FieldName, values: BookDraft) {
    if (!errors[field]) {
      return;
    }
    setErrors(bookFormErrors(values));
  }

  async function saveDraft() {
    if (!draft || savingRef.current || closing) {
      return;
    }
    const nextErrors = bookFormErrors(draft);
    const first = firstBookFormError(nextErrors);
    if (first) {
      setErrors(nextErrors);
      setSaveError("");
      const fields: Record<FieldName, RefObject<HTMLInputElement | null>> = {
        title: titleField,
        authors: authorField,
        link: linkField,
        readYear: yearField,
      };
      fields[first].current?.focus();
      return;
    }
    const title = draft.title.trim();
    const authors = draft.authors.trim();
    const rating = parseRating(draft.rating ? Number(draft.rating) : null);
    const readYear = parseReadYear(
      draft.readYear.trim() ? Number(draft.readYear.trim()) : null,
    );
    const readMonth = parseReadMonth(
      draft.readMonth ? Number(draft.readMonth) : null,
    );
    const link = parseBookLink(draft.link);
    savingRef.current = true;
    setSaving(true);
    setErrors({});
    setSaveError("");
    setStatus("Saving");
    try {
      let id = draft.id;
      let createdUntitled = false;
      if (!id) {
        const created = await fetch("/api/books", { method: "POST" });
        if (!created.ok) {
          setStatus("");
          setSaveError("Could not save. Your changes are still here. Try again.");
          return;
        }
        const body = (await created.json()) as { book: Book };
        id = body.book.id;
        createdUntitled = true;
        setDraft({ ...draft, id });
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
        setStatus("");
        setSaveError(
          createdUntitled
            ? "Could not save. The book was added as “Untitled book”. Try saving again."
            : "Could not save. Your changes are still here. Try again.",
        );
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
      returnFocus.current = draft.id ? draft.id : "add";
      startClose();
      showSaved();
      router.refresh();
    } catch {
      setStatus("");
      setSaveError("Could not save. Your changes are still here. Try again.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  function categoryExists(name: string): boolean {
    const needle = name.trim().toLowerCase();
    return tags.some(
      (tag) => pickText(tag.name, "en").trim().toLowerCase() === needle,
    );
  }

  async function createCategory(name: string, assignToDraft: boolean) {
    const trimmed = name.trim();
    if (!trimmed || creatingCategoryRef.current) {
      return;
    }
    if (categoryExists(trimmed)) {
      if (assignToDraft) {
        setInlineCategoryError("This category already exists.");
      } else {
        setCategoryError("This category already exists.");
      }
      return;
    }
    creatingCategoryRef.current = true;
    setCreatingCategory(true);
    setCategoryError("");
    setInlineCategoryError("");
    try {
      const response = await fetch("/api/tags", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: "book", name: localized(trimmed) }),
      });
      if (!response.ok) {
        if (assignToDraft) {
          setInlineCategoryError("Could not create the category.");
        } else {
          setCategoryError("Could not create the category.");
        }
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
    } finally {
      creatingCategoryRef.current = false;
      setCreatingCategory(false);
    }
  }

  async function saveRename(tag: Tag) {
    const name = renameDraft.trim();
    if (!name) {
      setRenameError("Enter a category name.");
      return;
    }
    const response = await fetch("/api/tags", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: tag.id, name: localized(name) }),
    });
    if (!response.ok) {
      setRenameError("Could not rename the category.");
      return;
    }
    const body = (await response.json()) as { tag: Tag };
    setTags((current) =>
      current.map((item) => (item.id === body.tag.id ? body.tag : item)),
    );
    setRenaming(null);
    setRenameError("");
    returnCategoryFocus.current = { kind: "rename", id: tag.id };
  }

  async function removeCategory(tag: Tag) {
    const response = await fetch("/api/tags", {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: tag.id }),
    });
    if (!response.ok) {
      setCategoryError("Could not delete the category.");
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
    returnCategoryFocus.current = { kind: "delete", id: tag.id };
  }

  function onEditorKey(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      requestClose();
      return;
    }
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      if (!confirmingDiscard) {
        void saveDraft();
      }
    }
  }

  function onBackdropPointerDown(event: PointerEvent<HTMLDialogElement>) {
    backdropArmed.current = event.target === event.currentTarget;
  }

  function onBackdropPointerUp(event: PointerEvent<HTMLDialogElement>) {
    if (backdropArmed.current && event.target === event.currentTarget) {
      requestClose();
    }
    backdropArmed.current = false;
  }

  const editor = draft ? (
    <dialog
      ref={dialogRef}
      className={
        closing
          ? "gr-custom-book-dialog gr-custom-book-dialog-closing"
          : "gr-custom-book-dialog"
      }
      aria-labelledby="book-dialog-title"
      aria-modal="true"
      aria-busy={saving || closing || undefined}
      tabIndex={-1}
      style={
        sheetBox
          ? {
              top: sheetBox.top,
              height: sheetBox.height,
              maxHeight: sheetBox.height,
            }
          : undefined
      }
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onPointerDown={onBackdropPointerDown}
      onPointerUp={onBackdropPointerUp}
      onPointerCancel={() => {
        backdropArmed.current = false;
      }}
    >
      <div className="gr-custom-dialog-head">
        <div className="gr-custom-dialog-heading">
          <h2 id="book-dialog-title" className="gr-custom-section-title">
            {opened?.id ? "Edit book" : "Add a book"}
          </h2>
          {opened?.id ? (
            <p className="gr-custom-dialog-subtitle">{opened.title}</p>
          ) : null}
        </div>
        <button
          type="button"
          className="gr-custom-dialog-close"
          aria-label="Close"
          title="Close"
          disabled={saving || closing}
          onClick={requestClose}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M5 5l10 10M15 5L5 15"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>
      <form
        id="book-editor"
        className="gr-custom-editor"
        onSubmit={(event) => {
          event.preventDefault();
          if (!confirmingDiscard) {
            void saveDraft();
          }
        }}
        onKeyDown={onEditorKey}
      >
      <section className="gr-custom-editor-group">
        <h3 className="gr-custom-group-title">Book</h3>
        <label className="gr-field" htmlFor="book-title">
          <span className="gr-label">Title</span>
          <input
            id="book-title"
            ref={titleField}
            className="gr-custom-input"
            value={draft.title}
            disabled={saving || closing}
            aria-invalid={errors.title ? true : undefined}
            aria-describedby={errors.title ? "book-title-error" : undefined}
            onChange={(event) => {
              const next = { ...draft, title: event.target.value };
              setDraft(next);
            }}
            onBlur={() => markInvalid("title", draft)}
          />
          <FieldError id="book-title-error" message={errors.title} />
        </label>
        <div className="gr-custom-two">
          <label className="gr-field" htmlFor="book-author">
            <span className="gr-label">Author</span>
            <input
              id="book-author"
              ref={authorField}
              className="gr-custom-input"
              value={draft.authors}
              disabled={saving || closing}
              aria-invalid={errors.authors ? true : undefined}
              aria-describedby={errors.authors ? "book-author-error" : undefined}
              onChange={(event) =>
                setDraft({ ...draft, authors: event.target.value })
              }
              onBlur={() => markInvalid("authors", draft)}
            />
            <FieldError id="book-author-error" message={errors.authors} />
          </label>
          <label className="gr-field" htmlFor="book-link">
            <span className="gr-label">Link</span>
            <input
              id="book-link"
              ref={linkField}
              className="gr-custom-input"
              inputMode="url"
              value={draft.link}
              disabled={saving || closing}
              aria-invalid={errors.link ? true : undefined}
              aria-describedby={
                errors.link ? "book-link-error book-link-help" : "book-link-help"
              }
              onChange={(event) =>
                setDraft({ ...draft, link: event.target.value })
              }
              onBlur={() => markInvalid("link", draft)}
            />
            <p className="gr-helper" id="book-link-help">
              Full address, starting with https://
            </p>
            <FieldError id="book-link-error" message={errors.link} />
          </label>
        </div>
        <label className="gr-field gr-custom-half" htmlFor="book-genre">
          <span className="gr-label">Genre</span>
          <input
            id="book-genre"
            className="gr-custom-input"
            value={draft.genre}
            disabled={saving || closing}
            onChange={(event) =>
              setDraft({ ...draft, genre: event.target.value })
            }
          />
        </label>
      </section>
      <section className="gr-custom-editor-group">
        <h3 className="gr-custom-group-title">Reading</h3>
        <label className="gr-field gr-custom-half" htmlFor="book-status">
          <span className="gr-label">Status</span>
          <select
            id="book-status"
            className="gr-custom-input"
            value={draft.status}
            disabled={saving || closing}
            onChange={(event) =>
              setDraft({
                ...draft,
                status: event.target.value as BookStatus,
              })
            }
          >
            {EDITOR_STATUS_ORDER.map((value) => (
              <option key={value} value={value}>
                {BOOK_STATUS_LABELS[value]}
              </option>
            ))}
          </select>
        </label>
        <fieldset className="gr-custom-rating-set">
          <legend className="gr-label">Rating</legend>
          <div className="gr-custom-rating">
            {[1, 2, 3, 4, 5].map((value) => (
              <label
                key={value}
                className={
                  draft.rating === String(value)
                    ? "gr-custom-rating-btn gr-custom-rating-on"
                    : "gr-custom-rating-btn"
                }
              >
                <input
                  className="gr-visually-hidden"
                  type="radio"
                  name="book-rating"
                  value={value}
                  checked={draft.rating === String(value)}
                  disabled={saving || closing}
                  onChange={() => setDraft({ ...draft, rating: String(value) })}
                />
                {value}
              </label>
            ))}
            {draft.rating ? (
              <button
                type="button"
                className="gr-button-quiet"
                disabled={saving || closing}
                onClick={() => setDraft({ ...draft, rating: "" })}
              >
                Clear rating
              </button>
            ) : null}
          </div>
        </fieldset>
        <div className="gr-custom-read-when">
          <label className="gr-field gr-custom-year" htmlFor="book-year">
            <span className="gr-label">Year read</span>
            <input
              id="book-year"
              ref={yearField}
              className="gr-custom-input"
              inputMode="numeric"
              autoComplete="off"
              maxLength={4}
              value={draft.readYear}
              disabled={saving || closing}
              aria-invalid={errors.readYear ? true : undefined}
              aria-describedby={errors.readYear ? "book-year-error" : undefined}
              onChange={(event) =>
                setDraft({ ...draft, readYear: event.target.value })
              }
              onBlur={() => markInvalid("readYear", draft)}
            />
            <FieldError id="book-year-error" message={errors.readYear} />
          </label>
          <label className="gr-field gr-custom-month" htmlFor="book-month">
            <span className="gr-label">Month read</span>
            <select
              id="book-month"
              className="gr-custom-input"
              value={draft.readMonth}
              disabled={saving || closing}
              aria-describedby="book-month-help"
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
            <p className="gr-helper" id="book-month-help">
              Needs a year.
            </p>
          </label>
        </div>
      </section>
      <fieldset className="gr-custom-editor-group">
        <legend className="gr-custom-group-title">Categories</legend>
        {tags.length === 0 ? (
          <p className="gr-meta">No categories yet.</p>
        ) : (
          <div className="gr-custom-chips">
            {tags.map((tag) => {
              const assigned = draft.categoryIds.includes(tag.id);
              return (
                <label
                  key={tag.id}
                  className={
                    assigned
                      ? "gr-custom-chip gr-custom-chip-on"
                      : "gr-custom-chip"
                  }
                >
                  <input
                    className="gr-visually-hidden"
                    type="checkbox"
                    checked={assigned}
                    disabled={saving || closing}
                    onChange={() =>
                      setDraft({
                        ...draft,
                        categoryIds: assigned
                          ? draft.categoryIds.filter((id) => id !== tag.id)
                          : [...draft.categoryIds, tag.id],
                      })
                    }
                  />
                  {assigned ? "✓ " : ""}
                  {pickText(tag.name, "en")}
                </label>
              );
            })}
          </div>
        )}
        <div className="gr-custom-inline-create">
          <label className="gr-field" htmlFor="book-new-category">
            <span className="gr-label">New category</span>
            <input
              id="book-new-category"
              className="gr-custom-input"
              value={inlineCategory}
              disabled={saving || creatingCategory}
              aria-invalid={inlineCategoryError ? true : undefined}
              aria-describedby={
                inlineCategoryError ? "book-new-category-error" : undefined
              }
              onChange={(event) => setInlineCategory(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void createCategory(inlineCategory, true);
                }
              }}
            />
            <FieldError
              id="book-new-category-error"
              message={inlineCategoryError}
            />
          </label>
          <button
            type="button"
            className="gr-button-secondary"
            disabled={saving || creatingCategory}
            onClick={() => void createCategory(inlineCategory, true)}
          >
            Create
          </button>
        </div>
      </fieldset>
      <section className="gr-custom-editor-group">
        <h3 className="gr-custom-group-title">Notes</h3>
        <label className="gr-field" htmlFor="book-description">
          <span className="gr-label">Description</span>
          <textarea
            id="book-description"
            className="gr-custom-input gr-custom-textarea"
            value={draft.description}
            disabled={saving || closing}
            onChange={(event) => {
              setDraft({ ...draft, description: event.target.value });
              growTextarea(event.currentTarget);
            }}
          />
        </label>
        <label className="gr-field" htmlFor="book-review">
          <span className="gr-label">Review</span>
          <textarea
            id="book-review"
            className="gr-custom-input gr-custom-textarea gr-custom-review"
            value={draft.review}
            disabled={saving || closing}
            onChange={(event) => {
              setDraft({ ...draft, review: event.target.value });
              growTextarea(event.currentTarget);
            }}
          />
        </label>
      </section>
      </form>
      <div
        className={
          keyboardOpen
            ? "gr-custom-dialog-foot gr-custom-dialog-foot-keyboard"
            : "gr-custom-dialog-foot"
        }
      >
        <p className="gr-visually-hidden" role="status">
          {saving ? "Saving" : ""}
        </p>
        {saveError ? (
          <p className="gr-error" role="alert">
            <span className="gr-custom-error-mark">!</span>
            {saveError}
          </p>
        ) : null}
        {confirmingDiscard ? (
          <div className="gr-custom-dialog-actions gr-custom-dialog-confirm">
            <p>Discard unsaved changes?</p>
            <button
              type="button"
              className="gr-button-secondary"
              onClick={closeEditor}
            >
              Discard
            </button>
            <button
              type="button"
              className="gr-button-primary"
              autoFocus
              onClick={keepEditing}
            >
              Keep editing
            </button>
          </div>
        ) : (
          <div className="gr-custom-dialog-actions">
            <button
              type="button"
              className="gr-button-secondary"
              disabled={saving || closing}
              onClick={requestClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="book-editor"
              className="gr-button-primary gr-custom-dialog-save"
              disabled={saving || closing}
            >
              {saving ? "Saving" : "Save"}
            </button>
          </div>
        )}
      </div>
    </dialog>
  ) : null;

  function publicBook(book: Book) {
    return (
      <li key={book.id} className="gr-custom-book">
        <p className="gr-custom-book-title">{pickText(book.title, "en")}</p>
        <p className="gr-meta">{pickText(book.authors, "en")}</p>
      </li>
    );
  }

  function ownerRow(book: Book) {
    const title = pickText(book.title, "en");
    return (
      <li key={book.id} className="gr-custom-owner-book">
        <div className="gr-custom-owner-row">
          <div className="gr-custom-owner-copy">
            <p className="gr-custom-owner-title">{title}</p>
            <p className="gr-meta">{ownerMeta(book)}</p>
          </div>
          <button
            type="button"
            className="gr-button-secondary"
            aria-haspopup="dialog"
            aria-label={`Edit ${title}`}
            ref={(node) => {
              editButtons.current[book.id] = node;
            }}
            onClick={() => openEdit(book)}
          >
            Edit
          </button>
        </div>
      </li>
    );
  }

  const categoryTools = session.authenticated ? (
    <section className="gr-custom-category-panel">
      <h2 className="gr-custom-section-title">Categories</h2>
      <form
        className="gr-custom-category-form"
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          void createCategory(newCategory, false);
        }}
      >
        <label className="gr-field" htmlFor="new-category">
          <span className="gr-label">New category</span>
          <input
            id="new-category"
            className="gr-custom-input"
            value={newCategory}
            disabled={creatingCategory}
            aria-invalid={categoryError ? true : undefined}
            aria-describedby={categoryError ? "new-category-error" : undefined}
            onChange={(event) => setNewCategory(event.target.value)}
          />
          <FieldError id="new-category-error" message={categoryError} />
        </label>
        <button
          type="submit"
          className="gr-button-secondary"
          disabled={creatingCategory}
        >
          Create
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
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      event.preventDefault();
                      setRenaming(null);
                      setRenameError("");
                      returnCategoryFocus.current = {
                        kind: "rename",
                        id: tag.id,
                      };
                    }
                  }}
                >
                  <label className="gr-field" htmlFor={`rename-${tag.id}`}>
                    <span className="gr-label">Category name</span>
                    <input
                      id={`rename-${tag.id}`}
                      className="gr-custom-input"
                      value={renameDraft}
                      onChange={(event) => setRenameDraft(event.target.value)}
                      autoFocus
                    />
                    <FieldError
                      id={`rename-${tag.id}-error`}
                      message={renameError}
                    />
                  </label>
                  <div className="gr-custom-actions">
                    <button type="submit" className="gr-button-secondary">
                      Save name
                    </button>
                    <button
                      type="button"
                      className="gr-button-secondary"
                      onClick={() => {
                        setRenaming(null);
                        setRenameError("");
                        returnCategoryFocus.current = {
                          kind: "rename",
                          id: tag.id,
                        };
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : confirmingDelete === tag.id ? (
                <div
                  className="gr-custom-category-confirm"
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      event.preventDefault();
                      setConfirmingDelete(null);
                      returnCategoryFocus.current = {
                        kind: "delete",
                        id: tag.id,
                      };
                    }
                  }}
                >
                  <p>
                    Delete “{pickText(tag.name, "en")}”? It will be removed from
                    books.
                  </p>
                  <div className="gr-custom-actions">
                    <button
                      type="button"
                      className="gr-button-secondary"
                      onClick={() => void removeCategory(tag)}
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      className="gr-button-secondary"
                      autoFocus
                      onClick={() => {
                        setConfirmingDelete(null);
                        returnCategoryFocus.current = {
                          kind: "delete",
                          id: tag.id,
                        };
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <p>{pickText(tag.name, "en")}</p>
                  <div className="gr-custom-actions">
                    <button
                      type="button"
                      className="gr-button-quiet"
                      ref={(node) => {
                        renameButtons.current[tag.id] = node;
                      }}
                      onClick={() => {
                        setRenaming(tag.id);
                        setRenameDraft(pickText(tag.name, "en"));
                        setConfirmingDelete(null);
                        setRenameError("");
                      }}
                    >
                      Rename
                    </button>
                    <button
                      type="button"
                      className="gr-button-quiet"
                      ref={(node) => {
                        deleteButtons.current[tag.id] = node;
                      }}
                      onClick={() => {
                        setConfirmingDelete(tag.id);
                        setRenaming(null);
                      }}
                    >
                      Delete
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

  return (
    <SiteLayout rail={<SiteNav current="/books" />} railEnd={<OwnerRail />}>
      <div
        className={
          session.authenticated
            ? "gr-custom-books gr-custom-books-owner"
            : "gr-custom-books"
        }
      >
        {session.authenticated ? (
          <div className="gr-custom-books-head">
            <h1 className="gr-title">Books</h1>
            <button
              ref={addButton}
              type="button"
              className="gr-button-secondary"
              aria-haspopup="dialog"
              onClick={openAdd}
            >
              Add a book
            </button>
          </div>
        ) : (
          <h1 className="gr-title">Books</h1>
        )}
        {session.authenticated ? (
          <p className="gr-status" role="status">
            {status}
          </p>
        ) : null}
        {session.authenticated ? (
          books.length === 0 ? (
            <div className="gr-custom-empty-owner">
              <p>No books yet.</p>
              <button
                type="button"
                className="gr-button-secondary"
                onClick={openAdd}
              >
                Add a book
              </button>
            </div>
          ) : (
            <ul className="gr-custom-owner-list">
              {books.map((book) => ownerRow(book))}
            </ul>
          )
        ) : (
          <ul>
            {books.map((book) => publicBook(book))}
          </ul>
        )}
        {categoryTools}
      </div>
      {editor && typeof document !== "undefined"
        ? createPortal(editor, document.body)
        : null}
    </SiteLayout>
  );
}
