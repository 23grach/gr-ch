import {
  clearCookie,
  createSession,
  OAUTH_STATE_COOKIE,
  readRequestCookie,
  requestSite,
  safeEqual,
  serializeCookie,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  unauthorized,
} from "@/lib/auth";
import { ownerFromGitHubCode } from "@/lib/github";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const expected = readRequestCookie(request, OAUTH_STATE_COOKIE);
  if (!code || !state || !expected || !safeEqual(state, expected)) {
    return unauthorized();
  }
  const allowed = await ownerFromGitHubCode(request, code);
  const site = requestSite(request);
  if (!allowed) {
    const denied = Response.redirect(new URL("/books?login=denied", site.origin));
    denied.headers.append(
      "set-cookie",
      clearCookie(OAUTH_STATE_COOKIE, site.secure),
    );
    return denied;
  }
  const token = await createSession();
  const response = Response.redirect(new URL("/books", site.origin));
  response.headers.append(
    "set-cookie",
    serializeCookie(SESSION_COOKIE, token, SESSION_MAX_AGE, site.secure),
  );
  response.headers.append(
    "set-cookie",
    clearCookie(OAUTH_STATE_COOKIE, site.secure),
  );
  return response;
}
