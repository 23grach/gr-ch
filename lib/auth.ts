import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { getSql, hasDatabaseUrl } from "./db";

export const SESSION_COOKIE = "grch_session";
export const CHALLENGE_COOKIE = "grch_challenge";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 14;
export const CHALLENGE_MAX_AGE = 60 * 5;

type SessionRow = {
  id: string;
};

export type RequestSite = {
  origin: string;
  rpID: string;
  secure: boolean;
};

export function hasAuthSecret(): boolean {
  return Boolean(process.env.AUTH_SECRET);
}

export function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error("AUTH_SECRET is not set");
  }
  return secret;
}

export function requestSite(request: Request): RequestSite {
  const url = new URL(request.url);
  const forwardedHost = request.headers.get("x-forwarded-host");
  const host = forwardedHost ?? request.headers.get("host") ?? url.host;
  const forwardedProto = request.headers.get("x-forwarded-proto");
  const proto = forwardedProto ?? url.protocol.replace(":", "");
  return {
    origin: `${proto}://${host}`,
    rpID: host.split(":")[0] ?? host,
    secure: proto === "https",
  };
}

export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) {
    return false;
  }
  return origin === requestSite(request).origin;
}

export function readRequestCookie(
  request: Request,
  name: string,
): string | undefined {
  const header = request.headers.get("cookie");
  if (!header) {
    return undefined;
  }
  for (const part of header.split(";")) {
    const trimmed = part.trim();
    const separator = trimmed.indexOf("=");
    if (separator === -1) {
      continue;
    }
    if (trimmed.slice(0, separator) === name) {
      return decodeURIComponent(trimmed.slice(separator + 1));
    }
  }
  return undefined;
}

export function serializeCookie(
  name: string,
  value: string,
  maxAge: number,
  secure: boolean,
): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAge}`,
  ];
  if (secure) {
    parts.push("Secure");
  }
  return parts.join("; ");
}

export function clearCookie(name: string, secure: boolean): string {
  return serializeCookie(name, "", 0, secure);
}

export function hashToken(token: string): string {
  return createHmac("sha256", getAuthSecret()).update(token).digest("hex");
}

export function randomToken(): string {
  return randomBytes(32).toString("base64url");
}

export function safeEqual(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }
  return timingSafeEqual(leftBuffer, rightBuffer);
}

let authSchemaReady: Promise<void> | null = null;

async function createAuthSchema(): Promise<void> {
  const sql = getSql();
  await sql`
    CREATE TABLE IF NOT EXISTS auth_sessions (
      id TEXT PRIMARY KEY,
      token_hash TEXT NOT NULL UNIQUE,
      created_at TIMESTAMPTZ NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS auth_passkeys (
      id TEXT PRIMARY KEY,
      public_key TEXT NOT NULL,
      counter INTEGER NOT NULL,
      transports JSONB,
      created_at TIMESTAMPTZ NOT NULL
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS auth_challenges (
      id TEXT PRIMARY KEY,
      challenge TEXT NOT NULL,
      kind TEXT NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS auth_owner (
      id TEXT PRIMARY KEY,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS auth_login_limits (
      bucket TEXT PRIMARY KEY,
      count INTEGER NOT NULL,
      window_start TIMESTAMPTZ NOT NULL
    )
  `;
}

export async function ensureAuthSchema(): Promise<void> {
  if (!authSchemaReady) {
    authSchemaReady = createAuthSchema().catch((error: unknown) => {
      authSchemaReady = null;
      throw error;
    });
  }
  await authSchemaReady;
}

export async function createSession(): Promise<string> {
  await ensureAuthSchema();
  const sql = getSql();
  const id = crypto.randomUUID();
  const token = randomToken();
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_MAX_AGE * 1000);
  await sql`
    INSERT INTO auth_sessions (id, token_hash, created_at, expires_at)
    VALUES (${id}, ${hashToken(token)}, ${now.toISOString()}, ${expires.toISOString()})
  `;
  return token;
}

export async function isOwnerSessionToken(
  token: string | undefined,
): Promise<boolean> {
  if (!token || !hasAuthSecret() || !hasDatabaseUrl()) {
    return false;
  }
  await ensureAuthSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT id
    FROM auth_sessions
    WHERE token_hash = ${hashToken(token)}
      AND expires_at > NOW()
  `) as SessionRow[];
  return Boolean(rows[0]);
}

export async function isOwnerRequest(request: Request): Promise<boolean> {
  return isOwnerSessionToken(readRequestCookie(request, SESSION_COOKIE));
}

export async function deleteSessionToken(token: string | undefined): Promise<void> {
  if (!token || !hasAuthSecret() || !hasDatabaseUrl()) {
    return;
  }
  await ensureAuthSchema();
  const sql = getSql();
  await sql`
    DELETE FROM auth_sessions
    WHERE token_hash = ${hashToken(token)}
  `;
}

export async function saveChallenge(
  kind: "login" | "register",
  challenge: string,
): Promise<string> {
  await ensureAuthSchema();
  const sql = getSql();
  await sql`
    DELETE FROM auth_challenges
    WHERE expires_at < NOW()
  `;
  const id = crypto.randomUUID();
  const expires = new Date(Date.now() + CHALLENGE_MAX_AGE * 1000);
  await sql`
    INSERT INTO auth_challenges (id, challenge, kind, expires_at)
    VALUES (${id}, ${challenge}, ${kind}, ${expires.toISOString()})
  `;
  return id;
}

export async function takeChallenge(
  id: string | undefined,
  kind: "login" | "register",
): Promise<string | null> {
  if (!id || !hasDatabaseUrl()) {
    return null;
  }
  await ensureAuthSchema();
  const sql = getSql();
  const rows = (await sql`
    DELETE FROM auth_challenges
    WHERE id = ${id}
      AND kind = ${kind}
      AND expires_at > NOW()
    RETURNING challenge
  `) as { challenge: string }[];
  return rows[0]?.challenge ?? null;
}

export function unauthorized(): Response {
  return Response.json({ error: "Unauthorized" }, { status: 401 });
}
