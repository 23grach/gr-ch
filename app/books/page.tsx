import { listBooks } from "@/lib/api";
import { BooksEditor } from "./books-editor";

export const dynamic = "force-static";

export default async function BooksPage() {
  const books = await listBooks();
  return (
    <main>
      <h1>Books</h1>
      <BooksEditor books={books} />
    </main>
  );
}
