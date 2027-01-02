import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import robots from "../app/robots";
import sitemap from "../app/sitemap";
import { metadata as loginMetadata } from "../app/login/page";
import { safeLoginNext } from "../lib/login-redirect";

test("login next stays on this site and defaults to books", () => {
  assert.equal(safeLoginNext(null), "/books");
  assert.equal(safeLoginNext("/"), "/");
  assert.equal(safeLoginNext("/books"), "/books");
  assert.equal(safeLoginNext("/" + "/evil.example"), "/books");
  assert.equal(safeLoginNext("https:" + "/" + "/evil.example"), "/books");
  assert.equal(safeLoginNext("/login"), "/books");
  assert.equal(safeLoginNext("/\\evil"), "/books");
});

test("login page is noindex", () => {
  assert.deepEqual(loginMetadata.robots, { index: false, follow: false });
});

test("sitemap lists public pages and skips login", () => {
  const urls = sitemap().map((entry) => entry.url);
  assert.deepEqual(urls, ["https://gr-ch.com/", "https://gr-ch.com/books"]);
  assert.equal(
    urls.some((url) => url.includes("/login")),
    false,
  );
});

test("robots disallow login", () => {
  const file = robots();
  const rules = Array.isArray(file.rules) ? file.rules[0] : file.rules;
  assert.equal(rules?.disallow, "/login");
});

test("public books and home sources have no login forms", () => {
  const books = readFileSync("app/books/books-editor.tsx", "utf8");
  const home = readFileSync("app/page.tsx", "utf8");
  const nav = readFileSync("app/site-nav.tsx", "utf8");
  for (const source of [books, home, nav]) {
    assert.doesNotMatch(source, /Setup code/);
    assert.doesNotMatch(source, /Log in/);
    assert.doesNotMatch(source, /\/login/);
  }
});

test("login form keeps setup, password, and passkey", () => {
  const source = readFileSync("app/login/login-form.tsx", "utf8");
  assert.match(source, /Setup code/);
  assert.match(source, /Log in with a passkey/);
  assert.match(source, /Save a passkey/);
  assert.match(source, /\/api\/auth\/setup/);
  assert.match(source, /\/api\/auth\/password/);
});
