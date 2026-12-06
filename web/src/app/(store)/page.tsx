import Image from "next/image";
import Link from "next/link";
import { HomeTabs } from "@/components/HomeTabs";
import { Icon } from "@/components/Icon";
import { ProductRail } from "@/components/ProductRail";
import { SectionTitle } from "@/components/SectionTitle";
import { ServiceStrip } from "@/components/ServiceStrip";
import {
  getCampaigns,
  getCollectionProducts,
  getCollections,
  getFacets,
  getLookbooks,
  getProducts,
  type Listing,
} from "@/lib/api";

const EMPTY: Listing = { results: [], count: 0, next: null, previous: null };

export default async function HomePage() {
  const [latest, collections, campaigns, rtw, unstitched, sale, facets, lookbooks] = await Promise.all([
    getProducts({ ordering: "-created_at" }).catch(() => EMPTY),
    getCollections().catch(() => []),
    getCampaigns(),
    getCollectionProducts("ready-to-wear").catch(() => EMPTY),
    getCollectionProducts("unstitched").catch(() => EMPTY),
    getCollectionProducts("sale").catch(() => EMPTY),
    getFacets(),
    getLookbooks(),
  ]);
  const campaign = campaigns[0];
  const heroImage = campaign?.image || latest.results[0]?.primary_image || null;
  const heroSide = latest.results.slice(1, 3);
  const rtwCover = collections.find((c) => c.slug === "ready-to-wear")?.cover_image;
  const unstitchedCover = collections.find((c) => c.slug === "unstitched")?.cover_image;
  const lookbook = lookbooks[0];

  return (
    <div>
      {/* Hero — editorial split: big image left, two stacked pieces right */}
      <section className="relative bg-plum-deep text-white">
        <div className="grid min-h-[78vh] md:grid-cols-[1.6fr_1fr]">
          <div className="relative min-h-[70vh] overflow-hidden md:min-h-0">
            {heroImage && (
              <Image src={heroImage} alt="" fill priority sizes="(max-width:768px) 100vw, 62vw" className="object-cover" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-plum-deep/90 via-plum-deep/35 to-plum-deep/10" />
            <div className="animate-fade-up absolute inset-x-0 bottom-0 px-6 pb-14 md:px-14 md:pb-20">
              <p className="eyebrow text-gold">New season</p>
              <h1 className="mt-4 max-w-xl text-[52px] leading-[1.02] md:text-[84px]">
                {campaign?.headline || "The Winter Edit"}
              </h1>
              <p className="mt-5 max-w-md text-[16px] leading-relaxed text-white/80">
                {campaign?.support_line ||
                  "Khaddar, karandi and velvet in deep, quiet colours. Cash on delivery across Pakistan."}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href={campaign?.cta_href || "/collections/ready-to-wear"} className="btn btn-light">
                  {campaign?.cta_label || "Shop ready to wear"}
                </Link>
                <Link href="/collections/unstitched" className="btn btn-ghost-light">
                  Shop unstitched
                </Link>
              </div>
            </div>
          </div>
          <div className="hidden grid-rows-2 md:grid">
            {heroSide.map((p, i) => (
              <Link key={p.id} href={`/products/${p.slug}`} className="group relative overflow-hidden">
                {p.primary_image && (
                  <Image src={p.primary_image} alt={p.title} fill sizes="38vw" className="object-cover transition duration-700 group-hover:scale-105" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-ink/60 to-transparent" />
                <div className="absolute bottom-6 left-6">
                  <p className="eyebrow text-white/80">{i === 0 ? "Just landed" : "Most loved"}</p>
                  <p className="mt-1 font-display text-2xl">{p.title}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 py-20 md:px-8 md:py-24">
        <SectionTitle eyebrow="Shop the edit" title="Find your piece" />
        <div className="mt-12 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
          {collections.map((c, i) => (
            <Link
              key={c.slug}
              href={`/collections/${c.slug}`}
              className="group relative block aspect-[3/4] overflow-hidden bg-sand animate-fade-up"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              {c.cover_image && (
                <Image src={c.cover_image} alt="" fill sizes="(max-width:768px) 50vw, 25vw" className="object-cover transition duration-700 group-hover:scale-105" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-ink/65 via-ink/5 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 text-center text-white">
                <p className="font-display text-[26px] md:text-[30px]">{c.title}</p>
                <p className="eyebrow mt-2 inline-flex items-center gap-2 text-white/85">
                  {c.product_count} pieces <Icon name="arrow-right" size={13} />
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* New arrivals tabs */}
      <section className="bg-paper py-20 md:py-24">
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          <SectionTitle
            eyebrow="Just in"
            title="New arrivals"
            subtitle="Fresh from the workshop — finished pret and unstitched sets for the season."
          />
          <HomeTabs
            tabs={[
              { key: "all", label: "All", products: latest.results.slice(0, 12) },
              { key: "rtw", label: "Ready to wear", products: rtw.results.slice(0, 12) },
              { key: "unstitched", label: "Unstitched", products: unstitched.results.slice(0, 12) },
            ]}
          />
          <div className="mt-12 text-center">
            <Link href="/shop" className="btn btn-outline">
              View all new in
            </Link>
          </div>
        </div>
      </section>

      {/* Editorial split banners */}
      <section className="mx-auto grid max-w-7xl gap-3 px-4 py-20 md:grid-cols-2 md:gap-5 md:px-8 md:py-24">
        {[
          {
            href: "/collections/unstitched",
            eyebrow: "Unstitched",
            title: "Your tailor, your fit",
            body: "Full fabric sets with shirt, trouser and dupatta lengths listed piece by piece.",
            image: unstitchedCover,
          },
          {
            href: "/collections/ready-to-wear",
            eyebrow: "Ready to wear",
            title: "Finished. Pressed. Tonight.",
            body: "Stitched in S to L with a size guide built for eastern cuts.",
            image: rtwCover,
          },
        ].map((b) => (
          <Link key={b.href} href={b.href} className="group relative flex aspect-[4/5] items-end overflow-hidden bg-plum md:aspect-[5/6]">
            {b.image && (
              <Image src={b.image} alt="" fill sizes="(max-width:768px) 100vw, 50vw" className="object-cover transition duration-1000 group-hover:scale-105" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-plum-deep/85 via-plum-deep/20 to-transparent" />
            <div className="relative p-8 text-white md:p-12">
              <p className="eyebrow text-gold">{b.eyebrow}</p>
              <h3 className="mt-3 text-[38px] leading-tight md:text-[48px]">{b.title}</h3>
              <p className="mt-3 max-w-sm text-[15px] text-white/80">{b.body}</p>
              <span className="eyebrow mt-6 inline-flex items-center gap-2 border-b border-white/60 pb-1">
                Explore <Icon name="arrow-right" size={14} />
              </span>
            </div>
          </Link>
        ))}
      </section>

      {/* Sale rail */}
      {sale.results.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-20 md:px-8 md:pb-24">
          <div className="mb-10 flex items-end justify-between gap-6">
            <div>
              <p className="eyebrow text-sale">Limited stock</p>
              <h2 className="mt-2 text-[34px] md:text-[44px]">On sale</h2>
            </div>
            <Link href="/collections/sale" className="eyebrow link-underline shrink-0 text-ink">
              Shop sale
            </Link>
          </div>
          <ProductRail products={sale.results} label="Sale pieces" />
        </section>
      )}

      {/* Shop by fabric */}
      {facets.fabrics.length > 0 && (
        <section className="bg-plum-tint py-16">
          <div className="mx-auto max-w-5xl px-4 text-center md:px-8">
            <p className="eyebrow text-gold-text">Shop by fabric</p>
            <h2 className="mt-3 text-[32px] md:text-[40px]">Choose by how it feels</h2>
            <div className="mt-8 flex flex-wrap justify-center gap-2.5">
              {facets.fabrics.map((f) => (
                <Link
                  key={f}
                  href={`/shop?fabric=${f}`}
                  className="min-h-11 border border-plum/25 bg-white/60 px-5 py-2.5 text-[13px] capitalize tracking-wide text-plum transition hover:border-plum hover:bg-plum hover:text-white"
                >
                  {f}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Lookbook */}
      {lookbook && (
        <section className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-20 md:grid-cols-2 md:px-8 md:py-24">
          <div className="relative aspect-[4/5] overflow-hidden bg-sand">
            {(lookbook.cover_image || latest.results[3]?.primary_image) && (
              <Image
                src={(lookbook.cover_image || latest.results[3]?.primary_image) as string}
                alt=""
                fill
                sizes="(max-width:768px) 100vw, 50vw"
                className="object-cover"
              />
            )}
          </div>
          <div className="md:px-10">
            <p className="eyebrow text-gold-text">Lookbook</p>
            <h2 className="mt-3 text-[44px] leading-tight md:text-[56px]">{lookbook.title}</h2>
            <p className="mt-5 max-w-md text-[16px] leading-relaxed text-ink-soft">{lookbook.body}</p>
            <Link href={`/lookbooks/${lookbook.slug}`} className="btn btn-dark mt-8">
              See the looks
            </Link>
          </div>
        </section>
      )}

      <ServiceStrip />
    </div>
  );
}
