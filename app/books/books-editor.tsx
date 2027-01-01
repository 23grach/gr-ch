"use client";

import { startAuthentication, startRegistration } from "@simplewebauthn/browser";
import type {
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Book } from "@/lib/api";
import { pickText, type LocalizedText } from "@/lib/text";

type SessionState = {
  authenticated: boolean;
  github: boolean;
  passkey: boolean;
};

type FieldName = "title" | "authors";

async function readSession(): Promise<SessionState> {
  const response = await fetch("/api/auth/session");
  if (!response.ok) {
    return { authenticated: false, github: false, passkey: false };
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

export function BooksEditor({ books: initialBooks }: { books: Book[] }) {
  const router = useRouter();
  const [books, setBooks] = useState(initialBooks);
  const [session, setSession] = useState<SessionState>({
    authenticated: false,
    github: false,
    passkey: false,
  });
  const [editing, setEditing] = useState<{
    id: string;
    field: FieldName;
  } | null>(null);
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    void readSession().then(async (next) => {
      setSession(next);
      if (next.authenticated) {
        setBooks(await readBooks());
      }
    });
  }, []);

  async function refreshSession() {
    const next = await readSession();
    setSession(next);
    if (next.authenticated) {
      setBooks(await readBooks());
    }
    router.refresh();
  }

  async function loginWithPasskey() {
    setStatus("");
    if (!session.passkey) {
      setStatus("Use GitHub once, then save a passkey.");
      return;
    }
    const optionsResponse = await fetch("/api/auth/passkey/login/options", {
      method: "POST",
    });
    if (!optionsResponse.ok) {
      setStatus("Passkey login is unavailable. Use GitHub once, then save a passkey.");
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
    } catch {
      setStatus("Passkey setup was cancelled.");
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setEditing(null);
    setSession({
      authenticated: false,
      github: session.github,
      passkey: session.passkey,
    });
    setStatus("");
    router.refresh();
  }

  function beginEdit(book: Book, field: FieldName) {
    if (!session.authenticated) {
      return;
    }
    setEditing({ id: book.id, field });
    setDraft(pickText(book[field], "en"));
  }

  async function saveEdit(book: Book) {
    if (!editing || editing.id !== book.id) {
      return;
    }
    const nextValue = draft.trim();
    if (!nextValue) {
      setStatus("Text cannot be empty.");
      return;
    }
    const title: LocalizedText =
      editing.field === "title"
        ? { ...book.title, en: nextValue }
        : book.title;
    const authors: LocalizedText =
      editing.field === "authors"
        ? { ...book.authors, en: nextValue }
        : book.authors;
    const response = await fetch("/api/books", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: book.id, title, authors }),
    });
    if (!response.ok) {
      setStatus("Could not save the book.");
      return;
    }
    const body = (await response.json()) as { book: Book };
    setBooks((current) =>
      current.map((item) => (item.id === body.book.id ? body.book : item)),
    );
    setEditing(null);
    setStatus("");
    router.refresh();
  }

  return (
    <>
      <p className="auth">
        {session.authenticated ? (
          <>
            <button type="button" onClick={() => void savePasskey()}>
              Save a passkey
            </button>
            <button type="button" onClick={() => void logout()}>
              Log out
            </button>
          </>
        ) : (
          <>
            <button type="button" onClick={() => void loginWithPasskey()}>
              Log in with a passkey
            </button>
            {session.github ? (
              <a href="/api/auth/github">Log in with GitHub</a>
            ) : (
              <span>GitHub login is not configured</span>
            )}
          </>
        )}
      </p>
      {status ? <p className="status">{status}</p> : null}
      <ul>
        {books.map((book) => (
          <li key={book.id}>
            {editing?.id === book.id && editing.field === "title" ? (
              <input
                aria-label="Book title"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onBlur={() => void saveEdit(book)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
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
                className="edit"
                onClick={() => beginEdit(book, "title")}
              >
                {pickText(book.title, "en")}
              </button>
            ) : (
              <p>{pickText(book.title, "en")}</p>
            )}
            {editing?.id === book.id && editing.field === "authors" ? (
              <input
                aria-label="Book authors"
                className="authors"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onBlur={() => void saveEdit(book)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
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
                className="edit authors"
                onClick={() => beginEdit(book, "authors")}
              >
                {pickText(book.authors, "en")}
              </button>
            ) : (
              <p className="authors">{pickText(book.authors, "en")}</p>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
