import assert from "node:assert/strict";
import test from "node:test";
import { isLocalizedText, localized, pickText } from "../lib/text";
import { createBook, listBooks, rejectPublicWrite, updateBook } from "../lib/api";

test("localized stores English and empty Russian by default", () => {
  assert.deepEqual(localized("The Pragmatic Programmer"), {
    en: "The Pragmatic Programmer",
    ru: "",
  });
});

test("pickText returns English on the English site", () => {
  const title = localized("The Pragmatic Programmer", "Прагматичный программист");
  assert.equal(pickText(title, "en"), "The Pragmatic Programmer");
});

test("pickText falls back to English when Russian is empty", () => {
  const title = localized("The Pragmatic Programmer");
  assert.equal(pickText(title, "ru"), "The Pragmatic Programmer");
});

test("isLocalizedText rejects a plain string", () => {
  assert.equal(isLocalizedText("The Pragmatic Programmer"), false);
});

test("public writes are rejected", async () => {
  const response = rejectPublicWrite();
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { error: "Unauthorized" });
});

test("listBooks is empty when DATABASE_URL is missing", async () => {
  const previous = process.env.DATABASE_URL;
  delete process.env.DATABASE_URL;
  try {
    assert.deepEqual(await listBooks(), []);
  } finally {
    if (previous === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = previous;
    }
  }
});

test("createBook rejects an empty English title", async () => {
  await assert.rejects(
    () =>
      createBook({
        slug: "the-pragmatic-programmer",
        title: { en: " ", ru: "" },
        authors: { en: "David Thomas and Andrew Hunt", ru: "" },
      }),
    /English book title is required/,
  );
});

test("updateBook rejects an empty English title", async () => {
  await assert.rejects(
    () =>
      updateBook({
        id: "book-1",
        title: { en: " ", ru: "" },
        authors: { en: "David Thomas and Andrew Hunt", ru: "" },
        status: "want",
        genre: { en: "", ru: "" },
        categoryIds: [],
        rating: null,
        readYear: null,
        readMonth: null,
        description: { en: "", ru: "" },
        review: { en: "", ru: "" },
        link: "",
      }),
    /English book title is required/,
  );
});
