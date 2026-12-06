import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { AddToCart } from "@/components/AddToCart";
import { getProduct } from "@/lib/api";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProduct(slug);
  return {
    title: p.seo_title || p.title,
    description: p.seo_description || p.short_description,
    alternates: { canonical: `/products/${slug}` },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProduct(slug);
  const primary =
    product.images.find((i) => i.is_primary)?.image || product.images[0]?.image || null;
  const offerPrice = product.variants[0]?.price;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.short_description,
    image: primary ? [primary] : [],
    brand: { "@type": "Brand", name: "Wansi" },
    offers: {
      "@type": "Offer",
      priceCurrency: "PKR",
      price: offerPrice,
      availability: product.in_stock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav className="mb-6 text-sm text-[var(--color-muted-foreground)]">
        <Link href="/">Home</Link>
        {product.collections[0] && (
          <>
            {" / "}
            <Link href={`/collections/${product.collections[0]}`}>{product.collections[0]}</Link>
          </>
        )}
        {" / "}
        <span>{product.title}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        <div className="relative aspect-[4/5] bg-[var(--color-muted)]">
          {primary && (
            <Image
              src={primary}
              alt={product.title}
              fill
              priority
              sizes="(max-width:1024px) 100vw, 50vw"
              className="object-cover"
            />
          )}
        </div>
        <div>
          <h1 className="text-3xl md:text-4xl">{product.title}</h1>
          <p className="mt-3 text-[var(--color-secondary)]">{product.short_description}</p>
          <p className="mt-2 text-sm text-[var(--color-muted-foreground)]">
            {product.fabric} · {product.piece_count} piece · {product.season}
          </p>
          <div className="mt-8 sticky bottom-0 bg-[var(--color-background)] py-4 lg:static">
            <AddToCart variants={product.variants} />
          </div>
          <div className="mt-10 space-y-3 text-sm leading-relaxed text-[var(--color-secondary)]">
            <p>{product.description}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
