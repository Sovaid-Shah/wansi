import type { MetadataRoute } from "next";
import { getSitemapData } from "@/lib/api";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "http://127.0.0.1:3000";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let data = { products: [] as string[], collections: [] as string[], pages: [] as string[], lookbooks: [] as string[] };
  try {
    data = await getSitemapData();
  } catch {
    /* API down during build */
  }
  const staticRoutes = ["", "/shop", "/about", "/shipping", "/returns", "/size-guide"].map((p) => ({
    url: `${SITE}${p || "/"}`,
    changeFrequency: "weekly" as const,
    priority: p === "" ? 1 : 0.5,
  }));
  return [
    ...staticRoutes,
    ...data.collections.map((slug) => ({
      url: `${SITE}/collections/${slug}`,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    ...data.products.map((slug) => ({
      url: `${SITE}/products/${slug}`,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    ...data.pages.map((slug) => ({
      url: `${SITE}/guides/${slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.4,
    })),
    ...data.lookbooks.map((slug) => ({
      url: `${SITE}/lookbooks/${slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
  ];
}
