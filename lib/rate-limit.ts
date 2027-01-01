import { getSql, hasDatabaseUrl } from "./db";
import { ensureAuthSchema } from "./auth";

export const LOGIN_ATTEMPT_LIMIT = 5;
export const LOGIN_ATTEMPT_WINDOW_MS = 15 * 60 * 1000;

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) {
      return first;
    }
  }
  return request.headers.get("x-real-ip") ?? "unknown";
}

export function loginBucket(kind: "password" | "passkey" | "setup", ip: string) {
  return `${kind}:${ip}`;
}

export async function tooManyLoginAttempts(bucket: string): Promise<boolean> {
  if (!hasDatabaseUrl()) {
    return true;
  }
  await ensureAuthSchema();
  const sql = getSql();
  const since = new Date(Date.now() - LOGIN_ATTEMPT_WINDOW_MS).toISOString();
  await sql`
    DELETE FROM auth_login_attempts
    WHERE created_at < ${since}
  `;
  const rows = (await sql`
    SELECT COUNT(*)::int AS count
    FROM auth_login_attempts
    WHERE bucket = ${bucket}
      AND created_at >= ${since}
  `) as { count: number }[];
  return (rows[0]?.count ?? 0) >= LOGIN_ATTEMPT_LIMIT;
}

export async function recordLoginAttempt(bucket: string): Promise<void> {
  if (!hasDatabaseUrl()) {
    return;
  }
  await ensureAuthSchema();
  const sql = getSql();
  await sql`
    INSERT INTO auth_login_attempts (id, bucket, created_at)
    VALUES (${crypto.randomUUID()}, ${bucket}, ${new Date().toISOString()})
  `;
}

export async function clearLoginAttempts(bucket: string): Promise<void> {
  if (!hasDatabaseUrl()) {
    return;
  }
  await ensureAuthSchema();
  const sql = getSql();
  await sql`
    DELETE FROM auth_login_attempts
    WHERE bucket = ${bucket}
  `;
}

export function tooManyAttempts(): Response {
  return Response.json({ error: "Too many attempts" }, { status: 429 });
}
