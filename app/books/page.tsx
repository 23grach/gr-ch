import { listBooks } from "@/lib/api";
import { listTags } from "@/lib/tags";
import { BooksEditor } from "./books-editor";

export const dynamic = "force-static";

export const metadata = {
  title: "Books",
  description: "Books",
};

export default async function BooksPage() {
  const books = await listBooks();
  const tags = await listTags("book");
  return <BooksEditor books={books} tags={tags} />;
}
