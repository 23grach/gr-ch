import { createBook } from "../lib/api";
import { hasDatabaseUrl } from "../lib/db";
import { localized } from "../lib/text";

async function seed() {
  if (!hasDatabaseUrl()) {
    if (process.env.VERCEL) {
      throw new Error("DATABASE_URL is required on Vercel");
    }
    return;
  }
  await createBook({
    slug: "the-pragmatic-programmer",
    title: localized("The Pragmatic Programmer"),
    authors: localized("David Thomas and Andrew Hunt"),
  });
}

seed().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Seed failed";
  process.stderr.write(`${message}\n`);
  process.exit(1);
});
