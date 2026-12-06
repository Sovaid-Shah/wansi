import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/ProductCard";
import { getLookbooks, getProduct } from "@/lib/api";

type Props = { params: Promise<{ slug: string }> };

export default async function LookbookPage({ params }: Props) {
  const { slug } = await params;
  const books = await getLookbooks();
  const book = books.find((b) => b.slug === slug);
  if (!book) notFound();
  const products = (await Promise.all(book.product_slugs.map((s) => getProduct(s).catch(() => null)))).filter(
    (p): p is NonNullable<typeof p> => !!p
  );

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-14 md:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <p className="eyebrow text-gold-text">Lookbook</p>
        <h1 className="mt-3 text-[48px] md:text-[64px]">{book.title}</h1>
        <p className="mt-4 text-[16px] leading-relaxed text-ink-soft">{book.body}</p>
      </div>
      <ul className="mt-14 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6">
        {products.map((p) => (
          <li key={p.id}>
            <ProductCard product={p} />
          </li>
        ))}
      </ul>
      <div className="mt-14 text-center">
        <Link href="/shop" className="btn btn-outline">
          Continue shopping
        </Link>
      </div>
    </div>
  );
}
