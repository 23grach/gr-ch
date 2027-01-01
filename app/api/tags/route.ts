import { revalidatePath } from "next/cache";
import { isOwnerRequest, isSameOrigin, unauthorized } from "@/lib/auth";
import { createTag, deleteTag, isTagKind, listTags, renameTag } from "@/lib/tags";
import { isLocalizedText } from "@/lib/text";

export async function GET() {
  const tags = await listTags("book");
  return Response.json({ tags });
}

export async function POST(request: Request) {
  if (!isSameOrigin(request) || !(await isOwnerRequest(request))) {
    return unauthorized();
  }
  const body: unknown = await request.json();
  if (typeof body !== "object" || body === null) {
    return Response.json({ error: "Invalid category" }, { status: 400 });
  }
  const record = body as Record<string, unknown>;
  if (!isTagKind(record.kind) || !isLocalizedText(record.name)) {
    return Response.json({ error: "Invalid category" }, { status: 400 });
  }
  try {
    const tag = await createTag({ kind: record.kind, name: record.name });
    revalidatePath("/books");
    return Response.json({ tag });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Category create failed";
    return Response.json({ error: message }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  if (!isSameOrigin(request) || !(await isOwnerRequest(request))) {
    return unauthorized();
  }
  const body: unknown = await request.json();
  if (typeof body !== "object" || body === null) {
    return Response.json({ error: "Invalid category" }, { status: 400 });
  }
  const record = body as Record<string, unknown>;
  if (typeof record.id !== "string" || !isLocalizedText(record.name)) {
    return Response.json({ error: "Invalid category" }, { status: 400 });
  }
  try {
    const tag = await renameTag(record.id, record.name);
    revalidatePath("/books");
    return Response.json({ tag });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Category rename failed";
    return Response.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  if (!isSameOrigin(request) || !(await isOwnerRequest(request))) {
    return unauthorized();
  }
  const body: unknown = await request.json();
  if (typeof body !== "object" || body === null) {
    return Response.json({ error: "Invalid category" }, { status: 400 });
  }
  const record = body as Record<string, unknown>;
  if (typeof record.id !== "string") {
    return Response.json({ error: "Invalid category" }, { status: 400 });
  }
  try {
    await deleteTag(record.id);
    revalidatePath("/books");
    return Response.json({ ok: true });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Category delete failed";
    return Response.json({ error: message }, { status: 400 });
  }
}
