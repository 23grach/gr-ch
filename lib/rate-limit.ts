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

export async function reserveLoginAttempt(bucket: string): Promise<boolean> {
  if (!hasDatabaseUrl()) {
    return false;
  }
  await ensureAuthSchema();
  const sql = getSql();
  const now = new Date();
  const since = new Date(now.getTime() - LOGIN_ATTEMPT_WINDOW_MS).toISOString();
  const rows = (await sql`
    INSERT INTO auth_login_limits (bucket, count, window_start)
    VALUES (${bucket}, 1, ${now.toISOString()})
    ON CONFLICT (bucket) DO UPDATE SET
      count = CASE
        WHEN auth_login_limits.window_start < ${since} THEN 1
        ELSE auth_login_limits.count + 1
      END,
      window_start = CASE
        WHEN auth_login_limits.window_start < ${since} THEN ${now.toISOString()}
        ELSE auth_login_limits.window_start
      END
    RETURNING count
  `) as { count: number }[];
  return (rows[0]?.count ?? LOGIN_ATTEMPT_LIMIT + 1) <= LOGIN_ATTEMPT_LIMIT;
}

export async function clearLoginAttempts(bucket: string): Promise<void> {
  if (!hasDatabaseUrl()) {
    return;
  }
  await ensureAuthSchema();
  const sql = getSql();
  await sql`
    DELETE FROM auth_login_limits
    WHERE bucket = ${bucket}
  `;
}

export function tooManyAttempts(): Response {
  return Response.json({ error: "Too many attempts" }, { status: 429 });
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
