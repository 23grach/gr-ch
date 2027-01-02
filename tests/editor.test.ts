import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  bookFormErrors,
  EDITOR_STATUS_ORDER,
  firstBookFormError,
} from "../lib/book-form";

test("book form errors use the spec messages", () => {
  assert.deepEqual(
    bookFormErrors({
      title: "",
      authors: "",
      link: "notaurl",
      readYear: "24",
      readMonth: "",
    }),
    {
      title: "Enter a title.",
      authors: "Enter an author.",
      link: "Enter a full link, starting with https://.",
      readYear: "Enter a four-digit year.",
    },
  );
  assert.equal(
    bookFormErrors({
      title: "Dune",
      authors: "Frank Herbert",
      link: "https://example.com/dune",
      readYear: "",
      readMonth: "3",
    }).readYear,
    "Enter the year too.",
  );
  assert.equal(
    firstBookFormError(
      bookFormErrors({
        title: "",
        authors: "Author",
        link: "",
        readYear: "",
        readMonth: "",
      }),
    ),
    "title",
  );
});

test("status options start with want to read", () => {
  assert.deepEqual(EDITOR_STATUS_ORDER, [
    "want",
    "reading",
    "read",
    "abandoned",
  ]);
});

test("owner editor opens in a modal and keeps the list", () => {
  const source = readFileSync("app/books/books-editor.tsx", "utf8");
  const shell = readFileSync("app/books/books-shell.tsx", "utf8");
  const css = readFileSync("app/globals.css", "utf8");
  assert.match(source, /gr-custom-books-owner/);
  assert.match(source, /from "@\/components\/ui\/dialog"/);
  assert.match(source, /from "@\/components\/ui\/sheet"/);
  assert.match(source, /ToggleGroup/);
  assert.match(source, /Edit book/);
  assert.match(source, /Add a book/);
  assert.match(shell, /import\("\.\/books-editor"\)/);
  assert.match(css, /--backdrop/);
  assert.match(source, /Clear rating/);
  assert.match(source, /Discard unsaved changes\?/);
  assert.match(source, /Needs a year\./);
  assert.match(source, /Full address, starting with https:/);
  assert.match(source, /Could not save\. Your changes are still here\. Try again\./);
  assert.match(css, /\.gr-error \{[\s\S]*color: var\(--text\);/);
  assert.doesNotMatch(css, /\.gr-error \{[\s\S]*color: var\(--coral\);/);
  assert.match(css, /\.gr-custom-book-dialog \{/);
});

test("login form uses the spec error copy", () => {
  const source = readFileSync("app/login/login-form.tsx", "utf8");
  assert.match(source, /Wrong password\./);
  assert.match(source, /Enter the password\./);
  assert.match(source, /Logging in/);
  assert.match(source, /Login is not configured\./);
  assert.match(source, /from "@\/components\/ui\/input"/);
  assert.match(source, /from "@\/components\/ui\/button"/);
});
