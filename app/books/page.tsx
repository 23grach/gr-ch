import { listBooks } from "@/lib/api";
import { BooksEditor } from "./books-editor";

export const dynamic = "force-static";

export const metadata = {
  title: "Books",
  description: "Books",
};

export default async function BooksPage() {
  const books = await listBooks();
  return <BooksEditor books={books} />;
}
