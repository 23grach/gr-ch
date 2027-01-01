import { requestSite, randomToken } from "./auth";
import { isOwnerGitHubUser, parseGitHubUser } from "./owner";

export function githubConfigured(): boolean {
  return Boolean(
    process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET,
  );
}

export function githubCallbackUrl(request: Request): string {
  return `${requestSite(request).origin}/api/auth/github/callback`;
}

export function githubAuthorizeUrl(request: Request, state: string): string {
  const clientId = process.env.GITHUB_CLIENT_ID;
  if (!clientId) {
    throw new Error("GITHUB_CLIENT_ID is not set");
  }
  const url = new URL("https://github.com/login/oauth/authorize");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", githubCallbackUrl(request));
  url.searchParams.set("state", state);
  url.searchParams.set("allow_signup", "false");
  return url.toString();
}

export function createOAuthState(): string {
  return randomToken();
}

export async function exchangeGitHubCode(
  request: Request,
  code: string,
): Promise<string | null> {
  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return null;
  }
  const response = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: githubCallbackUrl(request),
    }),
  });
  if (!response.ok) {
    return null;
  }
  const body: unknown = await response.json();
  if (typeof body !== "object" || body === null) {
    return null;
  }
  const token = (body as Record<string, unknown>).access_token;
  return typeof token === "string" ? token : null;
}

export async function fetchGitHubUser(accessToken: string) {
  const response = await fetch("https://api.github.com/user", {
    headers: {
      accept: "application/vnd.github+json",
      authorization: `Bearer ${accessToken}`,
      "user-agent": "gr-ch",
    },
  });
  if (!response.ok) {
    return null;
  }
  return parseGitHubUser(await response.json());
}

export async function ownerFromGitHubCode(
  request: Request,
  code: string,
): Promise<boolean> {
  const accessToken = await exchangeGitHubCode(request, code);
  if (!accessToken) {
    return false;
  }
  const user = await fetchGitHubUser(accessToken);
  return Boolean(user && isOwnerGitHubUser(user));
}
