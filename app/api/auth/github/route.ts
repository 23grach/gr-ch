import {
  OAUTH_STATE_COOKIE,
  requestSite,
  serializeCookie,
} from "@/lib/auth";
import {
  createOAuthState,
  githubAuthorizeUrl,
  githubConfigured,
} from "@/lib/github";

export async function GET(request: Request) {
  const site = requestSite(request);
  if (!githubConfigured()) {
    return Response.redirect(new URL("/books?login=unavailable", site.origin));
  }
  const state = createOAuthState();
  const response = Response.redirect(githubAuthorizeUrl(request, state));
  response.headers.append(
    "set-cookie",
    serializeCookie(OAUTH_STATE_COOKIE, state, 600, site.secure),
  );
  return response;
}
