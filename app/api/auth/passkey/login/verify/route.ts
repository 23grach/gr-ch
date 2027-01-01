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
import { verifyLogin } from "@/lib/passkeys";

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
  if (!isSameOrigin(request)) {
    return unauthorized();
  }
  const challenge = await takeChallenge(
    readRequestCookie(request, CHALLENGE_COOKIE),
    "login",
  );
  if (!challenge) {
    return unauthorized();
  }
  const body: unknown = await request.json();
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
