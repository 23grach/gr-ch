export function safeLoginNext(value: string | null | undefined): string {
  if (!value) {
    return "/books";
  }
  if (!value.startsWith("/") || value.charAt(1) === "/" || value.includes("\\")) {
    return "/books";
  }
  if (value === "/login" || value.startsWith("/login?")) {
    return "/books";
  }
  return value;
}
