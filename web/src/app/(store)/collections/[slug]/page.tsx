import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ListingView, pickFilters } from "@/components/ListingView";
import { getCollection, getCollectionProducts, getFacets } from "@/lib/api";
import { stripBrand } from "@/lib/site";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const c = await getCollection(slug);
    return {
      title: stripBrand(c.seo_title || c.title),
      description: c.seo_description || c.intro,
      alternates: { canonical: `/collections/${slug}` },
    };
  } catch {
    return { title: "Collection" };
  }
}

export default async function CollectionPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const filters = pickFilters(await searchParams);
  const collection = await getCollection(slug).catch(() => null);
  if (!collection) notFound();
  const [listing, facets] = await Promise.all([
    getCollectionProducts(slug, filters),
    getFacets(slug),
  ]);
  return (
    <ListingView
      title={collection.title}
      intro={collection.intro}
      description={collection.description}
      cover={collection.cover_image}
      crumbs={[{ label: collection.title }]}
      listing={listing}
      facets={facets}
      basePath={`/collections/${slug}`}
      params={filters}
    />
  );
}
