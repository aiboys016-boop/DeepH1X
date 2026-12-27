import type { MetadataRoute } from "next";

export const dynamic = "force-static";

const SITE_URL = "https://deep-h1-x.vercel.app";

const PRIVATE_PATHS = [
  "/entry",
  "/h1-register",
  "/xstock",
  "/print",
  "/registers",
  "/owner",
  "/settings",
  "/guide",
  "/reset-password",
  "/forgot-password",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/"],
        disallow: PRIVATE_PATHS,
      },
      {
        // Block AI model-training scrapers while keeping regular search indexing active.
        userAgent: ["GPTBot", "ClaudeBot", "CCBot", "Google-Extended", "Bytespider"],
        disallow: ["/"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
