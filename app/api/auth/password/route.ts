import {
  createSession,
  hasAuthSecret,
  isSameOrigin,
  requestSite,
  serializeCookie,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  unauthorized,
} from "@/lib/auth";
import { hasDatabaseUrl } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import {
  clearLoginAttempts,
  clientIp,
  loginBucket,
  recordLoginAttempt,
  tooManyAttempts,
  tooManyLoginAttempts,
} from "@/lib/rate-limit";
import { readOwnerPasswordHash } from "@/lib/setup";

export async function POST(request: Request) {
  if (!isSameOrigin(request) || !hasAuthSecret() || !hasDatabaseUrl()) {
    return unauthorized();
  }
  const bucket = loginBucket("password", clientIp(request));
  if (await tooManyLoginAttempts(bucket)) {
    return tooManyAttempts();
  }
  const body: unknown = await request.json();
  const password =
    typeof body === "object" &&
    body !== null &&
    typeof (body as Record<string, unknown>).password === "string"
      ? ((body as Record<string, unknown>).password as string)
      : "";
  const stored = await readOwnerPasswordHash();
  if (!stored || !(await verifyPassword(password, stored))) {
    await recordLoginAttempt(bucket);
    return unauthorized();
  }
  await clearLoginAttempts(bucket);
  const token = await createSession();
  const site = requestSite(request);
  const response = Response.json({ ok: true });
  response.headers.append(
    "set-cookie",
    serializeCookie(SESSION_COOKIE, token, SESSION_MAX_AGE, site.secure),
  );
  return response;
}
