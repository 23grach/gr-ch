import Link from "next/link";

export default function Home() {
  return (
    <main>
      <h1>gr-ch</h1>
      <p>
        <Link href="/books">Books</Link>
      </p>
    </main>
  );
}
