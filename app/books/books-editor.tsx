"use client";

import { XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { Toggle } from "@/components/ui/toggle";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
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

const statusItems = EDITOR_STATUS_ORDER.map((value) => ({
  label: BOOK_STATUS_LABELS[value],
  value,
}));

const monthItems = [
  { label: "No month", value: "none" },
  ...MONTH_LABELS.map((label, index) => ({
    label,
    value: String(index + 1),
  })),
];

const controlClass = "min-h-11 text-base md:text-base";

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

function ErrorText({ id, message }: { id: string; message?: string }) {
  if (!message) {
    return null;
  }
  return (
    <FieldError id={id} className="gr-error" role="status">
      <span className="gr-custom-error-mark">!</span>
      {message}
    </FieldError>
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
  const [session, setSession] = useState<SessionState>({ authenticated: true });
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
  const [mobile, setMobile] = useState(false);
  const savingRef = useRef(false);
  const creatingCategoryRef = useRef(false);
  const titleField = useRef<HTMLInputElement>(null);
  const authorField = useRef<HTMLInputElement>(null);
  const linkField = useRef<HTMLInputElement>(null);
  const yearField = useRef<HTMLInputElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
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
    const media = window.matchMedia("(max-width: 800px)");
    function syncMobile() {
      setMobile(media.matches);
    }
    syncMobile();
    media.addEventListener("change", syncMobile);
    return () => {
      media.removeEventListener("change", syncMobile);
    };
  }, []);

  useEffect(() => {
    if (!editorOpen) {
      return;
    }
    const body = document.querySelector("[data-slot=book-editor-body]");
    if (body instanceof HTMLElement) {
      body.scrollTop = 0;
    }
    for (const field of document.querySelectorAll("[data-slot=book-editor-body] textarea")) {
      if (field instanceof HTMLTextAreaElement) {
        growTextarea(field);
      }
    }
  }, [editorOpen, mobile]);

  useEffect(() => {
    if (!editorOpen) {
      return;
    }
    function syncSheet() {
      const narrow = window.matchMedia("(max-width: 800px)").matches;
      const viewport = window.visualViewport;
      if (!narrow || !viewport) {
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
    setSheetBox(null);
    setKeyboardOpen(false);
  }

  function closeEditor() {
    if (savingRef.current) {
      return;
    }
    finishClose();
  }

  function requestClose() {
    if (savingRef.current) {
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
    if (!draft || savingRef.current) {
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
      finishClose();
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

  function onOpenChange(
    open: boolean,
    details: { cancel: () => void },
  ) {
    if (open) {
      return;
    }
    details.cancel();
    requestClose();
  }

  function initialFocus() {
    if (window.matchMedia("(pointer: coarse)").matches) {
      return popupRef.current;
    }
    return titleField.current;
  }

  const locked = saving;
  const title = opened?.id ? "Edit book" : "Add a book";
  const subtitle = opened?.id ? opened.title : null;

  const editorForm = draft ? (
    <form
      id="book-editor"
      data-slot="book-editor-body"
      className="gr-custom-editor flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        if (!confirmingDiscard) {
          void saveDraft();
        }
      }}
      onKeyDown={onEditorKey}
    >
      <FieldSet className="gr-custom-editor-group">
        <FieldLegend className="gr-custom-group-title">Book</FieldLegend>
        <FieldGroup>
          <Field data-invalid={errors.title ? true : undefined}>
            <FieldLabel htmlFor="book-title">Title</FieldLabel>
            <Input
              id="book-title"
              ref={titleField}
              className={controlClass}
              value={draft.title}
              disabled={locked}
              aria-invalid={errors.title ? true : undefined}
              aria-describedby={errors.title ? "book-title-error" : undefined}
              onChange={(event) => {
                setDraft({ ...draft, title: event.target.value });
              }}
              onBlur={() => markInvalid("title", draft)}
            />
            <ErrorText id="book-title-error" message={errors.title} />
          </Field>
          <div className="gr-custom-two">
            <Field data-invalid={errors.authors ? true : undefined}>
              <FieldLabel htmlFor="book-author">Author</FieldLabel>
              <Input
                id="book-author"
                ref={authorField}
                className={controlClass}
                value={draft.authors}
                disabled={locked}
                aria-invalid={errors.authors ? true : undefined}
                aria-describedby={
                  errors.authors ? "book-author-error" : undefined
                }
                onChange={(event) =>
                  setDraft({ ...draft, authors: event.target.value })
                }
                onBlur={() => markInvalid("authors", draft)}
              />
              <ErrorText id="book-author-error" message={errors.authors} />
            </Field>
            <Field data-invalid={errors.link ? true : undefined}>
              <FieldLabel htmlFor="book-link">Link</FieldLabel>
              <Input
                id="book-link"
                ref={linkField}
                className={controlClass}
                inputMode="url"
                value={draft.link}
                disabled={locked}
                aria-invalid={errors.link ? true : undefined}
                aria-describedby={
                  errors.link
                    ? "book-link-error book-link-help"
                    : "book-link-help"
                }
                onChange={(event) =>
                  setDraft({ ...draft, link: event.target.value })
                }
                onBlur={() => markInvalid("link", draft)}
              />
              <FieldDescription id="book-link-help">
                Full address, starting with https://
              </FieldDescription>
              <ErrorText id="book-link-error" message={errors.link} />
            </Field>
          </div>
          <Field className="gr-custom-half">
            <FieldLabel htmlFor="book-genre">Genre</FieldLabel>
            <Input
              id="book-genre"
              className={controlClass}
              value={draft.genre}
              disabled={locked}
              onChange={(event) =>
                setDraft({ ...draft, genre: event.target.value })
              }
            />
          </Field>
        </FieldGroup>
      </FieldSet>
      <FieldSet className="gr-custom-editor-group">
        <FieldLegend className="gr-custom-group-title">Reading</FieldLegend>
        <FieldGroup>
          <Field className="gr-custom-half">
            <FieldLabel htmlFor="book-status">Status</FieldLabel>
            <Select
              items={statusItems}
              value={draft.status}
              disabled={locked}
              onValueChange={(value) => {
                if (!value) {
                  return;
                }
                setDraft({ ...draft, status: value as BookStatus });
              }}
            >
              <SelectTrigger
                id="book-status"
                className={`${controlClass} w-full`}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                <SelectGroup>
                  {statusItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel id="book-rating-label">Rating</FieldLabel>
            <div className="flex flex-wrap items-center gap-2">
              <ToggleGroup
                aria-labelledby="book-rating-label"
                value={draft.rating ? [draft.rating] : []}
                disabled={locked}
                variant="outline"
                spacing={2}
                onValueChange={(value) =>
                  setDraft({ ...draft, rating: value[0] ?? "" })
                }
              >
                {["1", "2", "3", "4", "5"].map((value) => (
                  <ToggleGroupItem
                    key={value}
                    value={value}
                    className="size-11 aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary aria-pressed:hover:text-primary-foreground"
                    aria-label={value}
                  >
                    {value}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              {draft.rating ? (
                <Button
                  type="button"
                  variant="link"
                  className="min-h-11 underline"
                  disabled={locked}
                  onClick={() => setDraft({ ...draft, rating: "" })}
                >
                  Clear rating
                </Button>
              ) : null}
            </div>
          </Field>
          <div className="gr-custom-read-when">
            <Field
              className="gr-custom-year"
              data-invalid={errors.readYear ? true : undefined}
            >
              <FieldLabel htmlFor="book-year">Year read</FieldLabel>
              <Input
                id="book-year"
                ref={yearField}
                className={controlClass}
                inputMode="numeric"
                autoComplete="off"
                maxLength={4}
                value={draft.readYear}
                disabled={locked}
                aria-invalid={errors.readYear ? true : undefined}
                aria-describedby={
                  errors.readYear ? "book-year-error" : undefined
                }
                onChange={(event) =>
                  setDraft({ ...draft, readYear: event.target.value })
                }
                onBlur={() => markInvalid("readYear", draft)}
              />
              <ErrorText id="book-year-error" message={errors.readYear} />
            </Field>
            <Field className="gr-custom-month">
              <FieldLabel htmlFor="book-month">Month read</FieldLabel>
              <Select
                items={monthItems}
                value={draft.readMonth || "none"}
                disabled={locked}
                onValueChange={(value) =>
                  setDraft({
                    ...draft,
                    readMonth: !value || value === "none" ? "" : value,
                  })
                }
              >
                <SelectTrigger
                  id="book-month"
                  className={`${controlClass} w-full`}
                  aria-describedby="book-month-help"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  <SelectGroup>
                    {monthItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <FieldDescription id="book-month-help">
                Needs a year.
              </FieldDescription>
            </Field>
          </div>
        </FieldGroup>
      </FieldSet>
      <FieldSet className="gr-custom-editor-group">
        <FieldLegend className="gr-custom-group-title">Categories</FieldLegend>
        <FieldGroup>
          {tags.length === 0 ? (
            <p className="gr-meta">No categories yet.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => {
                const assigned = draft.categoryIds.includes(tag.id);
                const name = pickText(tag.name, "en");
                return (
                  <Toggle
                    key={tag.id}
                    variant="outline"
                    pressed={assigned}
                    disabled={locked}
                    className="min-h-11 px-4"
                    onPressedChange={() =>
                      setDraft({
                        ...draft,
                        categoryIds: assigned
                          ? draft.categoryIds.filter((id) => id !== tag.id)
                          : [...draft.categoryIds, tag.id],
                      })
                    }
                  >
                    {assigned ? `✓ ${name}` : name}
                  </Toggle>
                );
              })}
            </div>
          )}
          <div className="gr-custom-inline-create flex">
            <Field
              className="min-w-0"
              data-invalid={inlineCategoryError ? true : undefined}
            >
              <FieldLabel htmlFor="book-new-category">New category</FieldLabel>
              <Input
                id="book-new-category"
                className={controlClass}
                value={inlineCategory}
                disabled={locked || creatingCategory}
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
              <ErrorText
                id="book-new-category-error"
                message={inlineCategoryError}
              />
            </Field>
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              disabled={locked || creatingCategory}
              onClick={() => void createCategory(inlineCategory, true)}
            >
              Create
            </Button>
          </div>
        </FieldGroup>
      </FieldSet>
      <FieldSet className="gr-custom-editor-group">
        <FieldLegend className="gr-custom-group-title">Notes</FieldLegend>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="book-description">Description</FieldLabel>
            <Textarea
              id="book-description"
              className="gr-custom-textarea min-h-24 text-base md:text-base"
              value={draft.description}
              disabled={locked}
              onChange={(event) => {
                setDraft({ ...draft, description: event.target.value });
                growTextarea(event.currentTarget);
              }}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="book-review">Review</FieldLabel>
            <Textarea
              id="book-review"
              className="gr-custom-textarea gr-custom-review min-h-40 text-base md:text-base"
              value={draft.review}
              disabled={locked}
              onChange={(event) => {
                setDraft({ ...draft, review: event.target.value });
                growTextarea(event.currentTarget);
              }}
            />
          </Field>
        </FieldGroup>
      </FieldSet>
    </form>
  ) : null;

  const footer = (
    <>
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
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            onClick={closeEditor}
          >
            Discard
          </Button>
          <Button
            type="button"
            className="min-h-11"
            autoFocus
            onClick={keepEditing}
          >
            Keep editing
          </Button>
        </div>
      ) : (
        <div className="gr-custom-dialog-actions">
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={locked}
            onClick={requestClose}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="book-editor"
            className="gr-custom-dialog-save min-h-11"
            disabled={locked}
          >
            {saving ? "Saving" : "Save"}
          </Button>
        </div>
      )}
    </>
  );

  const closeButton = (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="size-11"
      aria-label="Close"
      title="Close"
      disabled={locked}
      onClick={requestClose}
    >
      <XIcon />
      <span className="sr-only">Close</span>
    </Button>
  );

  const heading = (
    <div className="gr-custom-dialog-heading min-w-0">
      {mobile ? (
        <>
          <SheetTitle className="gr-custom-section-title">{title}</SheetTitle>
          {subtitle ? (
            <SheetDescription className="gr-custom-dialog-subtitle">
              {subtitle}
            </SheetDescription>
          ) : null}
        </>
      ) : (
        <>
          <DialogTitle className="gr-custom-section-title">{title}</DialogTitle>
          {subtitle ? (
            <DialogDescription className="gr-custom-dialog-subtitle">
              {subtitle}
            </DialogDescription>
          ) : null}
        </>
      )}
    </div>
  );

  const editor = draft ? (
    mobile ? (
      <Sheet open={editorOpen} onOpenChange={onOpenChange}>
        <SheetContent
          ref={popupRef}
          side="bottom"
          showCloseButton={false}
          initialFocus={initialFocus}
          aria-busy={saving || undefined}
          className="inset-0 flex h-dvh max-h-dvh w-full max-w-none flex-col gap-0 rounded-none border-0 p-0 shadow-none"
          style={
            sheetBox
              ? {
                  top: sheetBox.top,
                  height: sheetBox.height,
                  maxHeight: sheetBox.height,
                }
              : undefined
          }
        >
          <SheetHeader className="gr-custom-dialog-head flex-row items-center">
            {heading}
            {closeButton}
          </SheetHeader>
          {editorForm}
          <SheetFooter
            className={
              keyboardOpen
                ? "gr-custom-dialog-foot gr-custom-dialog-foot-keyboard mt-0 gap-3"
                : "gr-custom-dialog-foot mt-0 gap-3"
            }
          >
            {footer}
          </SheetFooter>
        </SheetContent>
      </Sheet>
    ) : (
      <Dialog open={editorOpen} onOpenChange={onOpenChange}>
        <DialogContent
          ref={popupRef}
          showCloseButton={false}
          initialFocus={initialFocus}
          aria-busy={saving || undefined}
          className="flex h-[calc(100dvh-48px)] max-h-[calc(100dvh-48px)] w-[min(640px,calc(100%-48px))] max-w-none flex-col gap-0 overflow-hidden rounded-[var(--radius-surface)] border border-[var(--border-strong)] bg-background p-0 shadow-none ring-0 sm:max-w-none"
        >
          <DialogHeader className="gr-custom-dialog-head flex-row items-center">
            {heading}
            {closeButton}
          </DialogHeader>
          {editorForm}
          <DialogFooter className="gr-custom-dialog-foot mx-0 mb-0 rounded-none border-t bg-background p-0 sm:flex-col sm:justify-start">
            {footer}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  ) : null;

  function ownerRow(book: Book) {
    const bookTitle = pickText(book.title, "en");
    return (
      <li key={book.id} className="gr-custom-owner-book">
        <div className="gr-custom-owner-row">
          <div className="gr-custom-owner-copy">
            <p className="gr-custom-owner-title">{bookTitle}</p>
            <p className="gr-meta">{ownerMeta(book)}</p>
          </div>
          <Button
            type="button"
            variant="outline"
            className="min-h-11 shrink-0"
            aria-haspopup="dialog"
            aria-label={`Edit ${bookTitle}`}
            ref={(node) => {
              editButtons.current[book.id] = node;
            }}
            onClick={() => openEdit(book)}
          >
            Edit
          </Button>
        </div>
      </li>
    );
  }

  const categoryTools = session.authenticated ? (
    <section className="gr-custom-category-panel">
      <h2 className="gr-custom-section-title">Categories</h2>
      <form
        className="gr-custom-category-form flex"
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          void createCategory(newCategory, false);
        }}
      >
        <Field
          className="min-w-0"
          data-invalid={categoryError ? true : undefined}
        >
          <FieldLabel htmlFor="new-category">New category</FieldLabel>
          <Input
            id="new-category"
            className={controlClass}
            value={newCategory}
            disabled={creatingCategory}
            aria-invalid={categoryError ? true : undefined}
            aria-describedby={categoryError ? "new-category-error" : undefined}
            onChange={(event) => setNewCategory(event.target.value)}
          />
          <ErrorText id="new-category-error" message={categoryError} />
        </Field>
        <Button
          type="submit"
          variant="outline"
          className="min-h-11"
          disabled={creatingCategory}
        >
          Create
        </Button>
      </form>
      {tags.length > 0 ? (
        <ul className="gr-custom-category-list">
          {tags.map((tag) => (
            <li key={tag.id} className="gr-custom-category-item">
              {renaming === tag.id ? (
                <form
                  className="gr-custom-rename-form flex w-full flex-col gap-3"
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
                  <Field data-invalid={renameError ? true : undefined}>
                    <FieldLabel htmlFor={`rename-${tag.id}`}>
                      Category name
                    </FieldLabel>
                    <Input
                      id={`rename-${tag.id}`}
                      className={controlClass}
                      value={renameDraft}
                      onChange={(event) => setRenameDraft(event.target.value)}
                      autoFocus
                    />
                    <ErrorText
                      id={`rename-${tag.id}-error`}
                      message={renameError}
                    />
                  </Field>
                  <div className="gr-custom-actions">
                    <Button type="submit" variant="outline" className="min-h-11">
                      Save name
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11"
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
                    </Button>
                  </div>
                </form>
              ) : confirmingDelete === tag.id ? (
                <div
                  className="gr-custom-category-confirm flex w-full flex-col gap-3"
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
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11"
                      onClick={() => void removeCategory(tag)}
                    >
                      Delete
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11"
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
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <p>{pickText(tag.name, "en")}</p>
                  <div className="gr-custom-actions">
                    <Button
                      type="button"
                      variant="link"
                      className="min-h-11 underline"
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
                    </Button>
                    <Button
                      type="button"
                      variant="link"
                      className="min-h-11 underline"
                      ref={(node) => {
                        deleteButtons.current[tag.id] = node;
                      }}
                      onClick={() => {
                        setConfirmingDelete(tag.id);
                        setRenaming(null);
                      }}
                    >
                      Delete
                    </Button>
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

  if (!session.authenticated) {
    return null;
  }

  return (
    <SiteLayout rail={<SiteNav current="/books" />} railEnd={<OwnerRail />}>
      <div className="gr-custom-books gr-custom-books-owner">
        <div className="gr-custom-books-head">
          <h1 className="gr-title">Books</h1>
          <Button
            ref={addButton}
            type="button"
            variant="outline"
            className="min-h-11"
            aria-haspopup="dialog"
            onClick={openAdd}
          >
            Add a book
          </Button>
        </div>
        <p className="gr-status" role="status">
          {status}
        </p>
        {books.length === 0 ? (
          <div className="gr-custom-empty-owner">
            <p>No books yet.</p>
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={openAdd}
            >
              Add a book
            </Button>
          </div>
        ) : (
          <ul className="gr-custom-owner-list">
            {books.map((book) => ownerRow(book))}
          </ul>
        )}
        {categoryTools}
      </div>
      {editor}
    </SiteLayout>
  );
}
