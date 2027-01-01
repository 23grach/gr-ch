import assert from "node:assert/strict";
import test from "node:test";
import { PATCH } from "../app/api/books/route";
import { GET as readSession } from "../app/api/auth/session/route";
import { GET as githubCallback } from "../app/api/auth/github/callback/route";
import { POST as passkeyLoginVerify } from "../app/api/auth/passkey/login/verify/route";
import { POST as passkeyRegisterOptions } from "../app/api/auth/passkey/register/options/route";
import {
  isOwnerGitHubUser,
  OWNER_GITHUB_ID,
  OWNER_GITHUB_LOGIN,
  parseGitHubUser,
} from "../lib/owner";
import { isOwnerSessionToken } from "../lib/auth";

test("GitHub login allows only Pavel's account", () => {
  assert.equal(
    isOwnerGitHubUser({ id: OWNER_GITHUB_ID, login: OWNER_GITHUB_LOGIN }),
    true,
  );
});

test("GitHub login denies a different user id", () => {
  assert.equal(isOwnerGitHubUser({ id: 1, login: OWNER_GITHUB_LOGIN }), false);
});

test("GitHub login denies a different login name", () => {
  assert.equal(isOwnerGitHubUser({ id: OWNER_GITHUB_ID, login: "octocat" }), false);
});

test("parseGitHubUser rejects a missing account", () => {
  assert.equal(parseGitHubUser({ login: "octocat" }), null);
});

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
    github: false,
    passkey: false,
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

test("GitHub callback denies a request with no state or code", async () => {
  const response = await githubCallback(
    new Request("http://localhost/api/auth/github/callback"),
  );
  assert.equal(response.status, 401);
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
