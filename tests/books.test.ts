import assert from "node:assert/strict";
import test from "node:test";
import { POST as createBookRequest, PATCH } from "../app/api/books/route";
import {
  DELETE as deleteTagRequest,
  PATCH as renameTagRequest,
  POST as createTagRequest,
} from "../app/api/tags/route";
import {
  BOOK_STATUSES,
  isBookStatus,
  parseBookLink,
  parseRating,
  parseReadMonth,
  parseReadYear,
  slugFromTitle,
  uniqueSlug,
} from "../lib/books";
import { isTagKind, TAG_KINDS } from "../lib/tags";

test("book statuses are the four planned values", () => {
  assert.deepEqual(BOOK_STATUSES, ["read", "want", "reading", "abandoned"]);
  assert.equal(isBookStatus("want"), true);
  assert.equal(isBookStatus("wishlist"), false);
});

test("rating accepts empty and 1 through 5", () => {
  assert.equal(parseRating(null), null);
  assert.equal(parseRating(""), null);
  assert.equal(parseRating(1), 1);
  assert.equal(parseRating(5), 5);
  assert.throws(() => parseRating(0), /Rating/);
  assert.throws(() => parseRating(6), /Rating/);
  assert.throws(() => parseRating(3.5), /Rating/);
});

test("read month accepts empty and 1 through 12", () => {
  assert.equal(parseReadMonth(null), null);
  assert.equal(parseReadMonth(1), 1);
  assert.equal(parseReadMonth(12), 12);
  assert.throws(() => parseReadMonth(0), /Month/);
  assert.throws(() => parseReadMonth(13), /Month/);
});

test("read year accepts empty and a four-digit year", () => {
  assert.equal(parseReadYear(null), null);
  assert.equal(parseReadYear(2024), 2024);
  assert.throws(() => parseReadYear(24), /Year/);
  assert.throws(() => parseReadYear(2024.5), /Year/);
});

test("book link accepts empty and http links", () => {
  assert.equal(parseBookLink(""), "");
  assert.equal(parseBookLink("https://example.com/book"), "https://example.com/book");
  assert.throws(() => parseBookLink("javascript:alert(1)"), /Link/);
  assert.throws(() => parseBookLink("not a url"), /Link/);
});

test("slugFromTitle makes a stable slug", () => {
  assert.equal(slugFromTitle("The Pragmatic Programmer"), "the-pragmatic-programmer");
  assert.equal(slugFromTitle("  "), "book");
});

test("uniqueSlug adds a suffix when the slug is taken", () => {
  assert.equal(uniqueSlug("dune", []), "dune");
  assert.equal(uniqueSlug("dune", ["dune"]), "dune-2");
  assert.equal(uniqueSlug("dune", ["dune", "dune-2"]), "dune-3");
});

test("tag kinds include book categories", () => {
  assert.deepEqual(TAG_KINDS, ["book"]);
  assert.equal(isTagKind("book"), true);
  assert.equal(isTagKind("wish"), false);
});

test("POST /api/books denies a write with no session", async () => {
  const response = await createBookRequest(
    new Request("http://localhost/api/books", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost",
      },
      body: JSON.stringify({
        title: { en: "Dune", ru: "" },
        authors: { en: "Frank Herbert", ru: "" },
      }),
    }),
  );
  assert.equal(response.status, 401);
});

test("PATCH /api/books denies a full-field write with no session", async () => {
  const response = await PATCH(
    new Request("http://localhost/api/books", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        id: "book-1",
        title: { en: "Changed", ru: "" },
        authors: { en: "Author", ru: "" },
        status: "reading",
        genre: { en: "Science fiction", ru: "" },
        categoryIds: [],
        rating: 5,
        readYear: 2024,
        readMonth: 3,
        description: { en: "A desert planet.", ru: "" },
        review: { en: "Loved it.", ru: "" },
        link: "https://example.com/dune",
      }),
    }),
  );
  assert.equal(response.status, 401);
});

test("tag writes deny a request with no session", async () => {
  const createResponse = await createTagRequest(
    new Request("http://localhost/api/tags", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost",
      },
      body: JSON.stringify({
        kind: "book",
        name: { en: "Favorites", ru: "" },
      }),
    }),
  );
  assert.equal(createResponse.status, 401);

  const renameResponse = await renameTagRequest(
    new Request("http://localhost/api/tags", {
      method: "PATCH",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost",
      },
      body: JSON.stringify({
        id: "tag-1",
        name: { en: "Keepers", ru: "" },
      }),
    }),
  );
  assert.equal(renameResponse.status, 401);

  const deleteResponse = await deleteTagRequest(
    new Request("http://localhost/api/tags", {
      method: "DELETE",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost",
      },
      body: JSON.stringify({ id: "tag-1" }),
    }),
  );
  assert.equal(deleteResponse.status, 401);
});
