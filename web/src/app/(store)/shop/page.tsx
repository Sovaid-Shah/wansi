import type { Metadata } from "next";
import { ListingView, pickFilters } from "@/components/ListingView";
import { getFacets, getProducts } from "@/lib/api";

export const metadata: Metadata = {
  title: "New In — Women's Clothing",
  description: "Everything new at Wansi: ready to wear, unstitched and accessories. Cash on delivery across Pakistan.",
  alternates: { canonical: "/shop" },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ShopPage({ searchParams }: Props) {
  const filters = pickFilters(await searchParams);
  const [listing, facets] = await Promise.all([
    getProducts({ ordering: "-created_at", ...filters }).catch(() => ({ results: [], count: 0, next: null, previous: null })),
    getFacets(),
  ]);
  return (
    <ListingView
      title="New In"
      intro="The latest from Wansi — pret, unstitched sets and finishing pieces, newest first."
      crumbs={[{ label: "New in" }]}
      listing={listing}
      facets={facets}
      basePath="/shop"
      params={filters}
    />
  );
}
