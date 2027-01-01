import { revalidatePath } from "next/cache";
import { listBooks, rejectPublicWrite, updateBook } from "@/lib/api";
import { isOwnerRequest, isSameOrigin, unauthorized } from "@/lib/auth";
import { isLocalizedText } from "@/lib/text";

export async function GET() {
  const books = await listBooks();
  return Response.json({ books });
}

export async function POST() {
  return rejectPublicWrite();
}

export async function PUT() {
  return rejectPublicWrite();
}

export async function PATCH(request: Request) {
  if (!isSameOrigin(request) || !(await isOwnerRequest(request))) {
    return unauthorized();
  }
  const body: unknown = await request.json();
  if (typeof body !== "object" || body === null) {
    return Response.json({ error: "Invalid book" }, { status: 400 });
  }
  const record = body as Record<string, unknown>;
  if (
    typeof record.id !== "string" ||
    !isLocalizedText(record.title) ||
    !isLocalizedText(record.authors)
  ) {
    return Response.json({ error: "Invalid book" }, { status: 400 });
  }
  try {
    const book = await updateBook({
      id: record.id,
      title: record.title,
      authors: record.authors,
    });
    revalidatePath("/books");
    return Response.json({ book });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Book update failed";
    return Response.json({ error: message }, { status: 400 });
  }
}

export async function DELETE() {
  return rejectPublicWrite();
}
