import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { getCollection, getCollectionProducts } from "@/lib/api";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const c = await getCollection(slug);
    return {
      title: c.seo_title || c.title,
      description: c.seo_description || c.intro,
      alternates: { canonical: `/collections/${slug}` },
    };
  } catch {
    return { title: "Collection" };
  }
}

export default async function CollectionPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const filters: Record<string, string> = {};
  for (const key of ["fabric", "color", "size", "season", "in_stock"]) {
    if (sp[key]) filters[key] = sp[key];
  }
  const [collection, products] = await Promise.all([
    getCollection(slug),
    getCollectionProducts(slug, filters),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <nav className="mb-6 text-sm text-[var(--color-muted-foreground)]">
        <Link href="/">Home</Link> / <span>{collection.title}</span>
      </nav>
      <h1 className="text-4xl">{collection.title}</h1>
      <p className="mt-3 max-w-2xl text-[var(--color-secondary)]">
        {collection.intro || collection.description.slice(0, 180)}
      </p>

      <form className="mt-8 flex flex-wrap gap-3 border-y border-[var(--color-border)] py-4">
        {["khaddar", "lawn", "linen", "velvet"].map((fabric) => (
          <Link
            key={fabric}
            href={`/collections/${slug}?fabric=${fabric}`}
            className="cursor-pointer border border-[var(--color-border)] px-3 py-2 text-sm capitalize"
            prefetch={false}
          >
            {fabric}
          </Link>
        ))}
        <Link
          href={`/collections/${slug}?in_stock=true`}
          className="cursor-pointer border border-[var(--color-border)] px-3 py-2 text-sm"
          prefetch={false}
        >
          In stock
        </Link>
        <Link href={`/collections/${slug}`} className="cursor-pointer px-3 py-2 text-sm underline">
          Clear
        </Link>
      </form>

      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {products.results.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>

      {products.results.length === 0 && (
        <p className="py-16 text-center text-[var(--color-secondary)]">
          Nothing here yet.{" "}
          <Link href="/collections/ready-to-wear" className="underline">
            Shop New In
          </Link>
        </p>
      )}

      <div className="prose mt-16 max-w-prose text-sm text-[var(--color-secondary)]">
        <p>{collection.description}</p>
      </div>
    </div>
  );
}
