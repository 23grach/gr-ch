import { listBooks, rejectPublicWrite } from "@/lib/api";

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

export async function PATCH() {
  return rejectPublicWrite();
}

export async function DELETE() {
  return rejectPublicWrite();
}
