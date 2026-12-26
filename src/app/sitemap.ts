import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (!base) return [];
  return ["", "/matches", "/squad", "/leaderboards", "/compare", "/reports", "/records", "/compare", "/head-to-head", "/chemistry", "/awards"].map((path) => ({
    url: `${base}${path}`,
    lastModified: new Date(),
  }));
}
