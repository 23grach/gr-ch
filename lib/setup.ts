import { createHmac, timingSafeEqual } from "node:crypto";
import { getSql, hasDatabaseUrl } from "./db";
import { ensureAuthSchema, getAuthSecret, hasAuthSecret } from "./auth";
import { hashPassword, passwordIsLongEnough } from "./password";

export function hasSetupCode(): boolean {
  return Boolean(process.env.SETUP_CODE);
}

export function setupCodeMatches(code: string | undefined): boolean {
  const expected = process.env.SETUP_CODE;
  if (!expected || !code || !hasAuthSecret()) {
    return false;
  }
  const left = createHmac("sha256", getAuthSecret()).update(code).digest();
  const right = createHmac("sha256", getAuthSecret()).update(expected).digest();
  return timingSafeEqual(left, right);
}

export async function hasOwnerPassword(): Promise<boolean> {
  if (!hasDatabaseUrl()) {
    return false;
  }
  await ensureAuthSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT id
    FROM auth_owner
    WHERE id = 'owner'
  `) as { id: string }[];
  return Boolean(rows[0]);
}

export async function readOwnerPasswordHash(): Promise<string | null> {
  if (!hasDatabaseUrl()) {
    return null;
  }
  await ensureAuthSchema();
  const sql = getSql();
  const rows = (await sql`
    SELECT password_hash
    FROM auth_owner
    WHERE id = 'owner'
  `) as { password_hash: string }[];
  return rows[0]?.password_hash ?? null;
}

export async function createOwnerPassword(password: string): Promise<boolean> {
  if (!passwordIsLongEnough(password) || (await hasOwnerPassword())) {
    return false;
  }
  const passwordHash = await hashPassword(password);
  const sql = getSql();
  const rows = (await sql`
    INSERT INTO auth_owner (id, password_hash, created_at)
    VALUES ('owner', ${passwordHash}, ${new Date().toISOString()})
    ON CONFLICT (id) DO NOTHING
    RETURNING id
  `) as { id: string }[];
  return Boolean(rows[0]);
}
