import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ProductGallery } from "@/components/ProductGallery";
import { ProductPurchase } from "@/components/ProductPurchase";
import { ProductRail } from "@/components/ProductRail";
import { getCollectionProducts, getProduct } from "@/lib/api";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const p = await getProduct(slug);
    return {
      title: p.seo_title || p.title,
      description: p.seo_description || p.short_description,
      alternates: { canonical: `/products/${slug}` },
      openGraph: { images: p.primary_image ? [p.primary_image] : [] },
    };
  } catch {
    return { title: "Product" };
  }
}

function Detail({ title, children, open = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group border-b border-line">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between text-[12px] font-medium uppercase tracking-[0.18em] [&::-webkit-details-marker]:hidden">
        {title}
        <span aria-hidden className="text-lg font-light transition group-open:rotate-45">+</span>
      </summary>
      <div className="pb-6 text-[14px] leading-relaxed text-ink-soft">{children}</div>
    </details>
  );
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProduct(slug).catch(() => null);
  if (!product) notFound();
  const primaryCollection = product.collections[0];
  const related = primaryCollection
    ? (await getCollectionProducts(primaryCollection, { exclude: slug }).catch(() => null))?.results ?? []
    : [];
  const sku = product.variants.find((v) => v.is_active)?.sku?.replace(/-[A-Z0-9]+$/, "");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.short_description,
    image: product.images.map((i) => i.image),
    sku,
    brand: { "@type": "Brand", name: "Wansi" },
    offers: {
      "@type": "Offer",
      priceCurrency: "PKR",
      price: product.price,
      availability: product.in_stock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };

  const attrs = [
    ["Fabric", product.fabric],
    ["Pieces", product.piece_count ? `${product.piece_count} piece` : ""],
    ["Season", product.season],
    ["Occasion", product.occasion],
    ["Silhouette", product.silhouette],
  ].filter(([, v]) => v);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-6 md:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Breadcrumbs
        items={[
          ...(primaryCollection
            ? [{ label: primaryCollection.replace(/-/g, " "), href: `/collections/${primaryCollection}` }]
            : []),
          { label: product.title },
        ]}
      />

      <div className="mt-6 grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
        <ProductGallery images={product.images} title={product.title} />

        <div className="lg:sticky lg:top-36 lg:self-start">
          <p className="eyebrow text-gold-text">
            {product.fabric} {product.piece_count ? `· ${product.piece_count} piece` : ""}
          </p>
          <h1 className="mt-3 text-[36px] leading-tight md:text-[44px]">{product.title}</h1>
          {sku && <p className="mt-2 text-[12px] tracking-wide text-ink-faint">SKU {sku}</p>}
          {product.short_description && (
            <p className="mt-4 text-[15px] leading-relaxed text-ink-soft">{product.short_description}</p>
          )}
          <div className="mt-7">
            <ProductPurchase slug={product.slug} title={product.title} variants={product.variants} />
          </div>
          <div className="mt-4">
            <Detail title="Description" open>
              <p className="whitespace-pre-line">{product.description}</p>
            </Detail>
            {attrs.length > 0 && (
              <Detail title="Details">
                <dl className="grid grid-cols-[110px_1fr] gap-y-2">
                  {attrs.map(([k, v]) => (
                    <div key={k} className="contents">
                      <dt className="text-ink">{k}</dt>
                      <dd className="capitalize">{v}</dd>
                    </div>
                  ))}
                </dl>
              </Detail>
            )}
            <Detail title="Care">
              <p>Gentle hand or machine wash cold, inside out. Dry in shade. Iron on low; avoid ironing directly on embroidery.</p>
            </Detail>
            <Detail title="Delivery & exchange">
              <p>
                Cash on delivery across Pakistan. Most cities receive orders in 2–5 working days; delivery is free on
                orders over Rs. 5,000. Unworn pieces with tags can be exchanged within 7 days.
              </p>
            </Detail>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-24" aria-labelledby="related">
          <h2 id="related" className="mb-10 text-center text-[34px] md:text-[40px]">
            You may also like
          </h2>
          <ProductRail products={related.slice(0, 8)} label="Related pieces" />
        </section>
      )}
    </div>
  );
}
