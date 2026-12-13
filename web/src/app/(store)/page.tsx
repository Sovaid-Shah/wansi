import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { HeroCarousel, type HeroSlide } from "@/components/HeroCarousel";
import { HomeTabs } from "@/components/HomeTabs";
import { ProductRail } from "@/components/ProductRail";
import { SectionTitle } from "@/components/SectionTitle";
import { ServiceStrip } from "@/components/ServiceStrip";
import {
  getCampaigns,
  getCollectionProducts,
  getCollections,
  getLookbooks,
  getProducts,
  type Collection,
  type Listing,
  type ProductCard,
} from "@/lib/api";

const EMPTY: Listing = { results: [], count: 0, next: null, previous: null };

/** Slides come from live campaigns; collection covers fill in so the hero is never a single static frame. */
function buildSlides(
  campaigns: Awaited<ReturnType<typeof getCampaigns>>,
  collections: Collection[],
  fallbackImage: string | null,
): HeroSlide[] {
  const slides: HeroSlide[] = campaigns
    .filter((c) => c.image)
    .slice(0, 4)
    .map((c, i) => ({
      id: `campaign-${i}`,
      image: c.image as string,
      headline: c.headline,
      support: c.support_line,
      ctaLabel: c.cta_label,
      ctaHref: c.cta_href,
    }));
  for (const c of collections) {
    if (slides.length >= 3) break;
    if (!c.cover_image || ["sale", "accessories"].includes(c.slug)) continue;
    slides.push({
      id: `collection-${c.slug}`,
      image: c.cover_image,
      headline: c.title,
      support: c.intro,
      ctaLabel: `Shop ${c.title.toLowerCase()}`,
      ctaHref: `/collections/${c.slug}`,
    });
  }
  if (slides.length === 0 && fallbackImage) {
    slides.push({
      id: "latest",
      image: fallbackImage,
      headline: "The new season",
      support: "Cash on delivery across Pakistan.",
      ctaLabel: "Shop new in",
      ctaHref: "/shop",
    });
  }
  return slides;
}

/** Hero only: 3 cached calls so first paint is not blocked by the full home waterfall. */
async function HomeHero() {
  const [latest, campaigns, collections] = await Promise.all([
    getProducts({ ordering: "-created_at", page_size: "1" }).catch(() => EMPTY),
    getCampaigns(),
    getCollections().catch(() => [] as Collection[]),
  ]);
  const slides = buildSlides(campaigns, collections, latest.results[0]?.primary_image ?? null);
  if (slides.length === 0) return <HeroFallback />;
  return <HeroCarousel slides={slides} />;
}

function HeroFallback() {
  return <div className="h-[calc(100svh-2rem)] min-h-[560px] animate-pulse bg-plum-deep" aria-busy="true" />;
}

/** Below the fold: 5 parallel calls, small pages. */
async function HomeBelowFold() {
  const [latest, collections, rtw, unstitched, lookbooks] = await Promise.all([
    getProducts({ ordering: "-created_at", page_size: "12" }).catch(() => EMPTY),
    getCollections().catch(() => [] as Collection[]),
    getCollectionProducts("ready-to-wear", { page_size: "8" }).catch(() => EMPTY),
    getCollectionProducts("unstitched", { page_size: "8" }).catch(() => EMPTY),
    getLookbooks(),
  ]);

  const saleProducts = latest.results.filter((p) => p.compare_at_price);
  const fabrics = Array.from(new Set(latest.results.map((p) => p.fabric).filter(Boolean))).sort();
  const rtwCover = collections.find((c) => c.slug === "ready-to-wear");
  const unstitchedCover = collections.find((c) => c.slug === "unstitched");
  const lookbook = lookbooks[0];

  return (
    <>
      {/* Gutterless tiles: the image is the navigation. */}
      {collections.length > 0 && (
        <section aria-label="Shop by category" className="grid grid-cols-2 md:grid-cols-4">
          {collections.map((c, i) => (
            <Link
              key={c.slug}
              href={`/collections/${c.slug}`}
              className="group relative block aspect-[3/4] overflow-hidden bg-sand"
            >
              {c.cover_image && (
                <Image
                  src={c.cover_image}
                  alt=""
                  fill
                  sizes="(max-width:768px) 50vw, 25vw"
                  quality={65}
                  priority={i < 2}
                  className="object-cover object-top transition duration-1000 group-hover:scale-105"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/5 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 text-white md:p-7">
                <p className="font-display text-[28px] leading-none md:text-[34px]">{c.title}</p>
                <p className="mt-2 text-[12px] tracking-wide text-white/85">
                  {c.product_count} {c.product_count === 1 ? "piece" : "pieces"}
                </p>
              </div>
            </Link>
          ))}
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 py-20 md:px-8 md:py-28">
        <HomeTabs
          title="New arrivals"
          subtitle="Finished pret and unstitched sets, fresh for the season."
          tabs={[
            { key: "all", label: "All", products: latest.results.slice(0, 12) },
            { key: "rtw", label: "Ready to wear", products: rtw.results.slice(0, 8) },
            { key: "unstitched", label: "Unstitched", products: unstitched.results.slice(0, 8) },
          ]}
        />
        <div className="mt-12">
          <Link href="/shop" className="btn btn-outline">
            View all new in
          </Link>
        </div>
      </section>

      {/* Two asymmetric bands, mirrored: image weight swaps sides so the page does not repeat one composition. */}
      {unstitchedCover && (
        <EditorialBand
          href="/collections/unstitched"
          label="Unstitched"
          title="Your tailor, your fit"
          body="Full fabric sets with shirt, trouser and dupatta lengths listed piece by piece."
          cta="Shop unstitched"
          image={unstitchedCover.cover_image}
          tone="sand"
        />
      )}
      {rtwCover && (
        <EditorialBand
          href="/collections/ready-to-wear"
          label="Ready to wear"
          title="Finished, pressed, tonight"
          body="Stitched in S to L, with a size guide built for eastern cuts."
          cta="Shop ready to wear"
          image={rtwCover.cover_image}
          tone="plum"
          flip
        />
      )}

      {saleProducts.length > 0 && <SaleRail products={saleProducts} />}

      {fabrics.length > 0 && (
        <section aria-labelledby="fabrics-h" className="bg-plum-tint py-16 md:py-24">
          <div className="mx-auto max-w-7xl px-4 md:px-8">
            <h2 id="fabrics-h" className="text-[15px] font-normal uppercase tracking-[0.18em] text-ink-soft [font-family:var(--font-body)]">
              Choose by how it feels
            </h2>
            <ul className="mt-6 flex flex-wrap gap-x-10 gap-y-2">
              {fabrics.map((f) => (
                <li key={f}>
                  <Link
                    href={`/shop?fabric=${f}`}
                    className="link-underline font-display text-[44px] capitalize leading-[1.2] text-plum transition hover:text-plum-deep md:text-[72px]"
                  >
                    {f}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {lookbook && (
        <section className="grid md:grid-cols-2">
          <div className="relative aspect-[4/5] overflow-hidden bg-sand md:aspect-auto md:min-h-[640px]">
            {(lookbook.cover_image || latest.results[3]?.primary_image) && (
              <Image
                src={(lookbook.cover_image || latest.results[3]?.primary_image) as string}
                alt=""
                fill
                sizes="(max-width:768px) 100vw, 50vw"
                quality={65}
                className="object-cover object-top"
              />
            )}
          </div>
          <div className="flex flex-col justify-center bg-paper px-6 py-16 md:px-16">
            <p className="eyebrow text-gold-text">Lookbook</p>
            <h2 className="mt-3 text-[44px] leading-tight md:text-[60px]">{lookbook.title}</h2>
            <p className="mt-5 max-w-md text-[16px] leading-relaxed text-ink-soft">{lookbook.body}</p>
            <div>
              <Link href={`/lookbooks/${lookbook.slug}`} className="btn btn-dark mt-8">
                See the looks
              </Link>
            </div>
          </div>
        </section>
      )}

      <ServiceStrip />
    </>
  );
}

function EditorialBand({
  href,
  label,
  title,
  body,
  cta,
  image,
  tone,
  flip = false,
}: {
  href: string;
  label: string;
  title: string;
  body: string;
  cta: string;
  image: string | null;
  tone: "sand" | "plum";
  flip?: boolean;
}) {
  const dark = tone === "plum";
  return (
    <section data-dark={dark ? "" : undefined} className={`grid md:grid-cols-12 ${dark ? "bg-plum-deep text-white" : "bg-sand text-ink"}`}>
      <Link
        href={href}
        aria-label={cta}
        className={`group relative block aspect-[4/5] overflow-hidden md:col-span-7 md:aspect-auto md:min-h-[680px] ${flip ? "md:order-2" : ""}`}
      >
        {image && (
          <Image
            src={image}
            alt=""
            fill
            sizes="(max-width:768px) 100vw, 58vw"
            quality={65}
            className="object-cover object-top transition duration-1000 group-hover:scale-105"
          />
        )}
      </Link>
      <div className={`flex flex-col justify-center px-6 py-14 md:col-span-5 md:px-16 ${flip ? "md:order-1" : ""}`}>
        <p className={`eyebrow ${dark ? "text-gold" : "text-gold-text"}`}>{label}</p>
        <h2 className="mt-4 text-[42px] leading-[1.05] md:text-[58px]">{title}</h2>
        <p className={`mt-5 max-w-sm text-[16px] leading-relaxed ${dark ? "text-white/80" : "text-ink-soft"}`}>{body}</p>
        <div>
          <Link href={href} className={`btn mt-8 ${dark ? "btn-light" : "btn-dark"}`}>
            {cta}
          </Link>
        </div>
      </div>
    </section>
  );
}

function SaleRail({ products }: { products: ProductCard[] }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 md:px-8 md:py-28">
      <SectionTitle
        title="On sale"
        subtitle="Limited stock. Sizes sell out first."
        action={
          <Link href="/collections/sale" className="hit eyebrow link-underline shrink-0 pb-2 text-ink">
            Shop sale
          </Link>
        }
      />
      <div className="mt-10">
        <ProductRail products={products} label="Sale pieces" />
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <div>
      <Suspense fallback={<HeroFallback />}>
        <HomeHero />
      </Suspense>
      <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-24" aria-busy="true" />}>
        <HomeBelowFold />
      </Suspense>
    </div>
  );
}
