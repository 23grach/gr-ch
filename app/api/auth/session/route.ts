import { isOwnerRequest } from "@/lib/auth";
import { hasDatabaseUrl } from "@/lib/db";
import { listPasskeys } from "@/lib/passkeys";
import { hasOwnerPassword, hasSetupCode } from "@/lib/setup";

export async function GET(request: Request) {
  const ready = hasDatabaseUrl() && process.env.AUTH_SECRET;
  const passkeys = ready ? await listPasskeys() : [];
  const password = ready ? await hasOwnerPassword() : false;
  return Response.json({
    authenticated: await isOwnerRequest(request),
    password,
    passkey: passkeys.length > 0,
    setup: !password && hasSetupCode(),
  });
}
