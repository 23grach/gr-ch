import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import {
  CHALLENGE_COOKIE,
  clearCookie,
  createSession,
  isSameOrigin,
  readRequestCookie,
  requestSite,
  serializeCookie,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  takeChallenge,
  unauthorized,
} from "@/lib/auth";
import { hasDatabaseUrl } from "@/lib/db";
import { verifyLogin } from "@/lib/passkeys";
import {
  clearLoginAttempts,
  clientIp,
  loginBucket,
  readJson,
  reserveLoginAttempt,
  tooManyAttempts,
} from "@/lib/rate-limit";

function isAuthenticationResponse(
  value: unknown,
): value is AuthenticationResponseJSON {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return typeof record.id === "string" && typeof record.response === "object";
}

export async function POST(request: Request) {
  if (!isSameOrigin(request) || !hasDatabaseUrl()) {
    return unauthorized();
  }
  const bucket = loginBucket("passkey", clientIp(request));
  if (!(await reserveLoginAttempt(bucket))) {
    return tooManyAttempts();
  }
  const challenge = await takeChallenge(
    readRequestCookie(request, CHALLENGE_COOKIE),
    "login",
  );
  if (!challenge) {
    return unauthorized();
  }
  const body = await readJson(request);
  if (!isAuthenticationResponse(body)) {
    return unauthorized();
  }
  const verified = await verifyLogin(request, body, challenge);
  const site = requestSite(request);
  if (!verified) {
    const denied = unauthorized();
    denied.headers.append(
      "set-cookie",
      clearCookie(CHALLENGE_COOKIE, site.secure),
    );
    return denied;
  }
  await clearLoginAttempts(bucket);
  const token = await createSession();
  const response = Response.json({ ok: true });
  response.headers.append(
    "set-cookie",
    serializeCookie(SESSION_COOKIE, token, SESSION_MAX_AGE, site.secure),
  );
  response.headers.append(
    "set-cookie",
    clearCookie(CHALLENGE_COOKIE, site.secure),
  );
  return response;
}
