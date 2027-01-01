import {
  CHALLENGE_COOKIE,
  CHALLENGE_MAX_AGE,
  isOwnerRequest,
  isSameOrigin,
  serializeCookie,
  unauthorized,
} from "@/lib/auth";
import { createRegisterOptions } from "@/lib/passkeys";

export async function POST(request: Request) {
  if (!isSameOrigin(request) || !(await isOwnerRequest(request))) {
    return unauthorized();
  }
  const { options, challengeId, site } = await createRegisterOptions(request);
  const response = Response.json(options);
  response.headers.append(
    "set-cookie",
    serializeCookie(CHALLENGE_COOKIE, challengeId, CHALLENGE_MAX_AGE, site.secure),
  );
  return response;
}
