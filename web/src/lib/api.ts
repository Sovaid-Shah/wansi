const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window === "undefined"
    ? process.env.API_PROXY_TARGET
      ? `${process.env.API_PROXY_TARGET}/api/v1`
      : "http://127.0.0.1:8000/api/v1"
    : "/api/v1");

export type ProductCard = {
  id: number;
  slug: string;
  title: string;
  price: string | null;
  compare_at_price: string | null;
  primary_image: string | null;
  secondary_image: string | null;
  colors: { name: string; hex: string }[];
  in_stock: boolean;
  fabric: string;
  piece_count: number;
  season: string;
};

export type Variant = {
  id: number;
  sku: string;
  size: string;
  color: string;
  color_hex: string;
  price: string;
  compare_at_price: string | null;
  stock: number;
  is_active: boolean;
};

export type ProductDetail = ProductCard & {
  short_description: string;
  description: string;
  occasion: string;
  silhouette: string;
  seo_title: string;
  seo_description: string;
  variants: Variant[];
  images: { id: number; image: string; alt: string; is_primary: boolean }[];
  collections: string[];
};

export type Collection = {
  id: number;
  title: string;
  slug: string;
  cover_image: string | null;
  product_count: number;
  description: string;
  intro: string;
  seo_title: string;
  seo_description: string;
};

async function apiGet<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    next: init?.next,
    headers: { Accept: "application/json", ...(init?.headers || {}) },
  });
  if (!res.ok) {
    throw new Error(`API ${path} failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export type Listing = { results: ProductCard[]; count: number; next: string | null; previous: string | null };

export type Facets = {
  colors: { name: string; hex: string }[];
  sizes: string[];
  fabrics: string[];
  piece_counts: number[];
};

export async function getFacets(collection?: string) {
  try {
    return await apiGet<Facets>(`/facets/${collection ? `?collection=${collection}` : ""}`, {
      next: { revalidate: 120 },
    });
  } catch {
    return { colors: [], sizes: [], fabrics: [], piece_counts: [] } as Facets;
  }
}

export async function getProducts(params: Record<string, string> = {}) {
  const qs = new URLSearchParams(params).toString();
  return apiGet<Listing>(
    `/products/${qs ? `?${qs}` : ""}`,
    { next: { revalidate: 60 } }
  );
}

export async function getProduct(slug: string) {
  return apiGet<ProductDetail>(`/products/${slug}/`, { next: { revalidate: 60 } });
}

export async function getCollections() {
  return apiGet<Collection[]>(`/collections/`, { next: { revalidate: 60 } });
}

export async function getCollection(slug: string) {
  return apiGet<Collection>(`/collections/${slug}/`, { next: { revalidate: 60 } });
}

export async function getCollectionProducts(slug: string, params: Record<string, string> = {}) {
  const qs = new URLSearchParams(params).toString();
  return apiGet<Listing>(
    `/collections/${slug}/products/${qs ? `?${qs}` : ""}`,
    { next: { revalidate: 60 } }
  );
}

export async function getCampaigns() {
  try {
    return await apiGet<
      {
        headline: string;
        support_line: string;
        cta_label: string;
        cta_href: string;
        image: string | null;
      }[]
    >(`/campaigns/`, { next: { revalidate: 60 } });
  } catch {
    return [];
  }
}

export async function getPage(slug: string) {
  return apiGet<{ title: string; body: string; seo_title: string; seo_description: string }>(
    `/pages/${slug}/`,
    { next: { revalidate: 120 } }
  );
}

export async function getSitemapData() {
  return apiGet<{
    products: string[];
    collections: string[];
    pages: string[];
    lookbooks: string[];
  }>(`/sitemap-data/`, { next: { revalidate: 300 } });
}

export async function getLookbooks() {
  try {
    const data = await apiGet<
      | { title: string; slug: string; body: string; cover_image: string | null; product_slugs: string[] }[]
      | { results: { title: string; slug: string; body: string; cover_image: string | null; product_slugs: string[] }[] }
    >(`/lookbooks/`, { next: { revalidate: 60 } });
    return Array.isArray(data) ? data : data.results;
  } catch {
    return [];
  }
}

export { API_URL };
export { formatPkr } from "./format";
