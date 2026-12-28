import type { MetadataRoute } from "next";

export const dynamic = "force-static";

const SITE_URL = "https://deep-h1-x.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE_URL,
      lastModified: new Date("2026-12-28"),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/privacy`,
      lastModified: new Date("2026-12-28"),
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${SITE_URL}/terms`,
      lastModified: new Date("2026-12-28"),
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];
}
