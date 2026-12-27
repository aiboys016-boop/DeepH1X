import type { MetadataRoute } from "next";

export const dynamic = "force-static";

const SITE_URL = "https://deep-h1-x.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE_URL,
      lastModified: new Date("2026-12-27"),
      changeFrequency: "weekly",
      priority: 1,
    },
  ];
}
