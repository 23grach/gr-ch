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
import { passwordIsLongEnough } from "@/lib/password";
import {
  clearLoginAttempts,
  clientIp,
  loginBucket,
  readJson,
  reserveLoginAttempt,
  tooManyAttempts,
} from "@/lib/rate-limit";
import {
  createOwnerPassword,
  hasOwnerPassword,
  setupCodeMatches,
} from "@/lib/setup";

export async function POST(request: Request) {
  if (!isSameOrigin(request) || !hasAuthSecret() || !hasDatabaseUrl()) {
    return unauthorized();
  }
  const bucket = loginBucket("setup", clientIp(request));
  if (!(await reserveLoginAttempt(bucket))) {
    return tooManyAttempts();
  }
  if (await hasOwnerPassword()) {
    return unauthorized();
  }
  const body = await readJson(request);
  if (typeof body !== "object" || body === null) {
    return unauthorized();
  }
  const record = body as Record<string, unknown>;
  const code = typeof record.code === "string" ? record.code : undefined;
  const password = typeof record.password === "string" ? record.password : "";
  if (!setupCodeMatches(code) || !passwordIsLongEnough(password)) {
    return unauthorized();
  }
  const created = await createOwnerPassword(password);
  if (!created) {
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
