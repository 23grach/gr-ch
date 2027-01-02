import Link from "next/link";
import { OWNER_DISPLAY_NAME } from "@/lib/owner";

export function SiteNav({ current }: { current?: "/" | "/books" }) {
  return (
    <>
      <p className="gr-identity">{OWNER_DISPLAY_NAME}</p>
      <nav className="gr-nav" aria-label="Site">
        <Link href="/" aria-current={current === "/" ? "page" : undefined}>
          Home
        </Link>
        <Link
          href="/books"
          aria-current={current === "/books" ? "page" : undefined}
        >
          Books
        </Link>
      </nav>
    </>
  );
}
