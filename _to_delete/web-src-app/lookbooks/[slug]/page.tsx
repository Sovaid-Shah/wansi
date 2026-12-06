import Link from "next/link";
import { getLookbooks, getProduct } from "@/lib/api";
import { ProductCard } from "@/components/ProductCard";

type Props = { params: Promise<{ slug: string }> };

export default async function LookbookPage({ params }: Props) {
  const { slug } = await params;
  const books = await getLookbooks();
  const book = books.find((b) => b.slug === slug);
  if (!book) {
    return <p className="mx-auto max-w-3xl px-4 py-16">Lookbook not found.</p>;
  }
  const products = (
    await Promise.all(
      book.product_slugs.map((s) => getProduct(s).catch(() => null))
    )
  ).filter(Boolean);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="text-4xl md:text-5xl">{book.title}</h1>
      <p className="mt-4 max-w-xl text-[var(--color-secondary)]">{book.body}</p>
      <div className="mt-12 grid grid-cols-2 gap-6 md:grid-cols-3">
        {products.map((p) => p && <ProductCard key={p.id} product={p} />)}
      </div>
      <Link href="/collections/ready-to-wear" className="mt-10 inline-block underline">
        Continue shopping
      </Link>
    </div>
  );
}
