import {
  CHALLENGE_COOKIE,
  clearCookie,
  deleteSessionToken,
  isSameOrigin,
  OAUTH_STATE_COOKIE,
  readRequestCookie,
  requestSite,
  SESSION_COOKIE,
  unauthorized,
} from "@/lib/auth";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return unauthorized();
  }
  await deleteSessionToken(readRequestCookie(request, SESSION_COOKIE));
  const site = requestSite(request);
  const response = Response.json({ ok: true });
  response.headers.append("set-cookie", clearCookie(SESSION_COOKIE, site.secure));
  response.headers.append(
    "set-cookie",
    clearCookie(OAUTH_STATE_COOKIE, site.secure),
  );
  response.headers.append(
    "set-cookie",
    clearCookie(CHALLENGE_COOKIE, site.secure),
  );
  return response;
}
