"use client";

import { useEffect, useState, type ComponentType } from "react";
import type { Book } from "@/lib/api";
import type { Tag } from "@/lib/tags";
import { pickText } from "@/lib/text";
import { OwnerRail } from "../owner-rail";
import { SiteLayout } from "../site-layout";
import { SiteNav } from "../site-nav";

type SessionState = {
  authenticated: boolean;
};

const loggedOut: SessionState = {
  authenticated: false,
};

async function readSession(): Promise<SessionState> {
  const response = await fetch("/api/auth/session");
  if (!response.ok) {
    return loggedOut;
  }
  return (await response.json()) as SessionState;
}

function PublicBooks({ books }: { books: Book[] }) {
  return (
    <SiteLayout rail={<SiteNav current="/books" />} railEnd={<OwnerRail />}>
      <div className="gr-custom-books">
        <h1 className="gr-title">Books</h1>
        <ul>
          {books.map((book) => (
            <li key={book.id} className="gr-custom-book">
              <p className="gr-custom-book-title">{pickText(book.title, "en")}</p>
              <p className="gr-meta">{pickText(book.authors, "en")}</p>
            </li>
          ))}
        </ul>
      </div>
    </SiteLayout>
  );
}

export function BooksShell({
  books,
  tags,
}: {
  books: Book[];
  tags: Tag[];
}) {
  const [Editor, setEditor] = useState<ComponentType<{
    books: Book[];
    tags: Tag[];
  }> | null>(null);

  useEffect(() => {
    async function syncSession() {
      const next = await readSession();
      if (!next.authenticated) {
        setEditor(null);
        return;
      }
      const loaded = await import("./books-editor");
      setEditor(() => loaded.BooksEditor);
    }
    void syncSession();
    window.addEventListener("grch-session", syncSession);
    return () => {
      window.removeEventListener("grch-session", syncSession);
    };
  }, []);

  if (Editor) {
    return <Editor books={books} tags={tags} />;
  }

  return <PublicBooks books={books} />;
}
