import assert from "node:assert/strict";
import test from "node:test";
import { PATCH } from "../app/api/books/route";
import { GET as readSession } from "../app/api/auth/session/route";
import { POST as setupOwner } from "../app/api/auth/setup/route";
import { POST as loginWithPassword } from "../app/api/auth/password/route";
import { POST as passkeyLoginVerify } from "../app/api/auth/passkey/login/verify/route";
import { POST as passkeyRegisterOptions } from "../app/api/auth/passkey/register/options/route";
import { isOwnerSessionToken } from "../lib/auth";
import {
  hashPassword,
  passwordIsLongEnough,
  verifyPassword,
} from "../lib/password";
import { LOGIN_ATTEMPT_LIMIT, readJson } from "../lib/rate-limit";
import { setupCodeMatches } from "../lib/setup";

test("a missing session token is not the owner", async () => {
  assert.equal(await isOwnerSessionToken(undefined), false);
});

test("session reports a logged-out visitor", async () => {
  const response = await readSession(
    new Request("http://localhost/api/auth/session"),
  );
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    authenticated: false,
    password: false,
    passkey: false,
    setup: false,
  });
});

test("PATCH /api/books denies a write with no session", async () => {
  const response = await PATCH(
    new Request("http://localhost/api/books", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        id: "book-1",
        title: { en: "Changed", ru: "" },
        authors: { en: "Author", ru: "" },
      }),
    }),
  );
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { error: "Unauthorized" });
});

test("passkey login verification denies a request with no challenge", async () => {
  const response = await passkeyLoginVerify(
    new Request("http://localhost/api/auth/passkey/login/verify", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost",
      },
      body: JSON.stringify({ id: "missing" }),
    }),
  );
  assert.equal(response.status, 401);
});

test("passkey registration options deny a request with no owner session", async () => {
  const response = await passkeyRegisterOptions(
    new Request("http://localhost/api/auth/passkey/register/options", {
      method: "POST",
      headers: { origin: "http://localhost" },
    }),
  );
  assert.equal(response.status, 401);
});

test("setup denies a request with no setup code", async () => {
  const previousSecret = process.env.AUTH_SECRET;
  const previousCode = process.env.SETUP_CODE;
  process.env.AUTH_SECRET = "test-secret";
  process.env.SETUP_CODE = "SETUP-CODE";
  try {
    const response = await setupOwner(
      new Request("http://localhost/api/auth/setup", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost",
        },
        body: JSON.stringify({ password: "long-enough-password" }),
      }),
    );
    assert.equal(response.status, 401);
  } finally {
    if (previousSecret === undefined) {
      delete process.env.AUTH_SECRET;
    } else {
      process.env.AUTH_SECRET = previousSecret;
    }
    if (previousCode === undefined) {
      delete process.env.SETUP_CODE;
    } else {
      process.env.SETUP_CODE = previousCode;
    }
  }
});

test("password login denies a request with no stored owner", async () => {
  const response = await loginWithPassword(
    new Request("http://localhost/api/auth/password", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost",
      },
      body: JSON.stringify({ password: "long-enough-password" }),
    }),
  );
  assert.equal(response.status, 401);
});

test("the setup code matches only the configured value", () => {
  const previousSecret = process.env.AUTH_SECRET;
  const previousCode = process.env.SETUP_CODE;
  process.env.AUTH_SECRET = "test-secret";
  process.env.SETUP_CODE = "SETUP-CODE";
  try {
    assert.equal(setupCodeMatches("SETUP-CODE"), true);
    assert.equal(setupCodeMatches("OTHER-CODE"), false);
    assert.equal(setupCodeMatches(undefined), false);
  } finally {
    if (previousSecret === undefined) {
      delete process.env.AUTH_SECRET;
    } else {
      process.env.AUTH_SECRET = previousSecret;
    }
    if (previousCode === undefined) {
      delete process.env.SETUP_CODE;
    } else {
      process.env.SETUP_CODE = previousCode;
    }
  }
});

test("a short password is rejected", () => {
  assert.equal(passwordIsLongEnough("short"), false);
  assert.equal(passwordIsLongEnough("long-enough"), true);
});

test("argon2id accepts the owner password and rejects another", async () => {
  const stored = await hashPassword("owner-password");
  assert.equal(stored.startsWith("$argon2id$"), true);
  assert.equal(await verifyPassword("owner-password", stored), true);
  assert.equal(await verifyPassword("other-password", stored), false);
});

test("login allows five attempts in the window", () => {
  assert.equal(LOGIN_ATTEMPT_LIMIT, 5);
});

test("malformed JSON is treated as an empty body", async () => {
  const body = await readJson(
    new Request("http://localhost/api/auth/password", {
      method: "POST",
      body: "{",
    }),
  );
  assert.equal(body, null);
});

test("password login denies malformed JSON", async () => {
  const response = await loginWithPassword(
    new Request("http://localhost/api/auth/password", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost",
      },
      body: "{",
    }),
  );
  assert.equal(response.status, 401);
});
