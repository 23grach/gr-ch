import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: "https://gr-ch.com/" },
    { url: "https://gr-ch.com/books" },
  ];
}
