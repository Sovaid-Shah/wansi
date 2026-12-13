import type { MetadataRoute } from "next";
import { getSitemapData } from "@/lib/api";
import { SITE_URL } from "@/lib/site";

/** CMS page slugs that map to dedicated App Router paths (not /guides/…). */
const PAGE_PATHS: Record<string, string> = {
  "size-guide": "/size-guide",
  shipping: "/shipping",
  returns: "/returns",
  about: "/about",
  faq: "/faq",
  contact: "/contact",
  privacy: "/privacy",
  terms: "/terms",
};

function pagePath(slug: string) {
  return PAGE_PATHS[slug] || `/guides/${slug}`;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  let data = {
    products: [] as string[],
    collections: [] as string[],
    pages: [] as string[],
    lookbooks: [] as string[],
  };
  try {
    data = await getSitemapData();
  } catch {
    /* API down during build — still emit static URLs */
  }

  const staticRoutes: MetadataRoute.Sitemap = [
    "",
    "/shop",
    "/about",
    "/shipping",
    "/returns",
    "/size-guide",
    "/faq",
    "/contact",
    "/privacy",
    "/terms",
    "/guides/unstitched-vs-pret",
  ].map((path) => ({
    url: `${SITE_URL}${path || "/"}`,
    lastModified: now,
    changeFrequency: (path === "" || path === "/shop" ? "daily" : "weekly") as
      | "daily"
      | "weekly",
    priority: path === "" ? 1 : path === "/shop" ? 0.9 : 0.5,
  }));

  const seen = new Set(staticRoutes.map((r) => r.url));

  const extras: MetadataRoute.Sitemap = [];

  for (const slug of data.collections) {
    const url = `${SITE_URL}/collections/${slug}`;
    if (seen.has(url)) continue;
    seen.add(url);
    extras.push({
      url,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.8,
    });
  }

  for (const slug of data.products) {
    extras.push({
      url: `${SITE_URL}/products/${slug}`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.7,
    });
  }

  for (const slug of data.pages) {
    const url = `${SITE_URL}${pagePath(slug)}`;
    if (seen.has(url)) continue;
    seen.add(url);
    extras.push({
      url,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    });
  }

  for (const slug of data.lookbooks) {
    extras.push({
      url: `${SITE_URL}/lookbooks/${slug}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.5,
    });
  }

  return [...staticRoutes, ...extras];
}
