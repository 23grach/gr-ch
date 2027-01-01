import type { RegistrationResponseJSON } from "@simplewebauthn/server";
import {
  CHALLENGE_COOKIE,
  clearCookie,
  isOwnerRequest,
  isSameOrigin,
  readRequestCookie,
  requestSite,
  takeChallenge,
  unauthorized,
} from "@/lib/auth";
import { verifyRegister } from "@/lib/passkeys";
import { readJson } from "@/lib/rate-limit";

function isRegistrationResponse(
  value: unknown,
): value is RegistrationResponseJSON {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return typeof record.id === "string" && typeof record.response === "object";
}

export async function POST(request: Request) {
  if (!isSameOrigin(request) || !(await isOwnerRequest(request))) {
    return unauthorized();
  }
  const challenge = await takeChallenge(
    readRequestCookie(request, CHALLENGE_COOKIE),
    "register",
  );
  if (!challenge) {
    return unauthorized();
  }
  const body = await readJson(request);
  if (!isRegistrationResponse(body)) {
    return unauthorized();
  }
  const verified = await verifyRegister(request, body, challenge);
  const site = requestSite(request);
  const response = verified
    ? Response.json({ ok: true })
    : unauthorized();
  response.headers.append(
    "set-cookie",
    clearCookie(CHALLENGE_COOKIE, site.secure),
  );
  return response;
}
