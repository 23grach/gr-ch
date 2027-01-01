import { isOwnerRequest } from "@/lib/auth";
import { githubConfigured } from "@/lib/github";

export async function GET(request: Request) {
  return Response.json({
    authenticated: await isOwnerRequest(request),
    github: githubConfigured(),
  });
}
