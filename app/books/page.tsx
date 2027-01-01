import { listBooks } from "@/lib/api";
import { pickText } from "@/lib/text";

export const dynamic = "force-static";

export default async function BooksPage() {
  const books = await listBooks();
  return (
    <main>
      <h1>Books</h1>
      <ul>
        {books.map((book) => (
          <li key={book.id}>
            <p>{pickText(book.title, "en")}</p>
            <p className="authors">{pickText(book.authors, "en")}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
