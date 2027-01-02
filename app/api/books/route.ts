import { revalidatePath } from "next/cache";
import {
  createBook,
  listBooks,
  readBookUpdate,
  rejectPublicWrite,
  updateBook,
} from "@/lib/api";
import { isOwnerRequest, isSameOrigin, unauthorized } from "@/lib/auth";
import { localized } from "@/lib/text";

export async function GET() {
  const books = await listBooks();
  return Response.json({ books });
}

export async function POST(request: Request) {
  if (!isSameOrigin(request) || !(await isOwnerRequest(request))) {
    return unauthorized();
  }
  try {
    const book = await createBook({
      title: localized("Untitled book"),
      authors: localized("Unknown author"),
      status: "want",
    });
    revalidatePath("/books");
    return Response.json({ book });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Book create failed";
    return Response.json({ error: message }, { status: 400 });
  }
}

export async function PUT() {
  return rejectPublicWrite();
}

export async function PATCH(request: Request) {
  if (!isSameOrigin(request) || !(await isOwnerRequest(request))) {
    return unauthorized();
  }
  try {
    const book = await updateBook(readBookUpdate(await request.json()));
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
