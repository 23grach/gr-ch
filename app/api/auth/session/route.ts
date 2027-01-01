import { isOwnerRequest } from "@/lib/auth";
import { hasDatabaseUrl } from "@/lib/db";
import { githubConfigured } from "@/lib/github";
import { listPasskeys } from "@/lib/passkeys";

export async function GET(request: Request) {
  const passkeys =
    hasDatabaseUrl() && process.env.AUTH_SECRET ? await listPasskeys() : [];
  return Response.json({
    authenticated: await isOwnerRequest(request),
    github: githubConfigured(),
    passkey: passkeys.length > 0,
  });
}
