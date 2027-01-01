import {
  CHALLENGE_COOKIE,
  CHALLENGE_MAX_AGE,
  hasAuthSecret,
  isSameOrigin,
  serializeCookie,
  unauthorized,
} from "@/lib/auth";
import { hasDatabaseUrl } from "@/lib/db";
import { createLoginOptions } from "@/lib/passkeys";

export async function POST(request: Request) {
  if (!isSameOrigin(request) || !hasAuthSecret() || !hasDatabaseUrl()) {
    return unauthorized();
  }
  const { options, challengeId, site } = await createLoginOptions(request);
  const response = Response.json(options);
  response.headers.append(
    "set-cookie",
    serializeCookie(CHALLENGE_COOKIE, challengeId, CHALLENGE_MAX_AGE, site.secure),
  );
  return response;
}
