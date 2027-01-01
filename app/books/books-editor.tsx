"use client";

import { startAuthentication, startRegistration } from "@simplewebauthn/browser";
import type {
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Book } from "@/lib/api";
import { pickText, type LocalizedText } from "@/lib/text";
import { SiteLayout } from "../site-layout";
import { SiteNav } from "../site-nav";

type SessionState = {
  authenticated: boolean;
  password: boolean;
  passkey: boolean;
  setup: boolean;
};

type FieldName = "title" | "authors";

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

export function BooksEditor({ books: initialBooks }: { books: Book[] }) {
  const router = useRouter();
  const [books, setBooks] = useState(initialBooks);
  const [session, setSession] = useState<SessionState>(loggedOut);
  const [sessionReady, setSessionReady] = useState(false);
  const [editing, setEditing] = useState<{
    id: string;
    field: FieldName;
  } | null>(null);
  const [draft, setDraft] = useState("");
  const [setupCode, setSetupCode] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("");
  const editField = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const field = editField.current;
    if (!field) {
      return;
    }
    field.style.height = "auto";
    field.style.height = `${field.scrollHeight}px`;
  }, [draft, editing]);

  useEffect(() => {
    void readSession().then(async (next) => {
      setSession(next);
      setSessionReady(true);
      if (next.authenticated) {
        setBooks(await readBooks());
      }
    });
  }, []);

  async function refreshSession() {
    const next = await readSession();
    setSession(next);
    setSessionReady(true);
    if (next.authenticated) {
      setBooks(await readBooks());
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
    setSession({
      authenticated: false,
      password: session.password,
      passkey: session.passkey,
      setup: false,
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

  return (
    <SiteLayout rail={<SiteNav current="/books" />} railEnd={auth}>
      <div className="gr-custom-books">
        <h1 className="gr-title">Books</h1>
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
                  aria-label="Book authors"
                  className="gr-custom-edit-field gr-meta"
                  rows={1}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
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
            </li>
          ))}
        </ul>
      </div>
    </SiteLayout>
  );
}
