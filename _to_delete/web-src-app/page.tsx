import Image from "next/image";
import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { getCampaigns, getCollections, getProducts } from "@/lib/api";

export default async function HomePage() {
  const [products, collections, campaigns] = await Promise.all([
    getProducts().catch(() => ({ results: [] as Awaited<ReturnType<typeof getProducts>>["results"] })),
    getCollections().catch(() => []),
    getCampaigns(),
  ]);
  const campaign = campaigns[0];

  return (
    <div>
      <section className="relative min-h-[70vh] w-full overflow-hidden bg-[var(--color-primary)] text-[var(--color-on-primary)]">
        <div className="absolute inset-0 opacity-40">
          <Image
            src="/brand/logo-silver.svg"
            alt=""
            fill
            priority
            className="object-cover opacity-20"
            aria-hidden
          />
        </div>
        <div className="relative mx-auto flex min-h-[70vh] max-w-6xl flex-col justify-end px-4 py-16">
          <p className="mb-3 text-sm uppercase tracking-[0.2em] text-white/70">Wansi</p>
          <h1 className="max-w-xl text-4xl leading-tight md:text-6xl">
            {campaign?.headline || "Winter, cut clean"}
          </h1>
          <p className="mt-4 max-w-md text-base text-white/80">
            {campaign?.support_line ||
              "Pret and unstitched for women who want fabric honesty and COD at the door."}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href={campaign?.cta_href || "/collections/ready-to-wear"}
              className="cursor-pointer bg-[var(--color-accent)] px-6 py-3 text-sm font-medium text-[var(--color-on-accent)]"
            >
              {campaign?.cta_label || "Shop ready to wear"}
            </Link>
            <Link
              href="/collections/unstitched"
              className="cursor-pointer border border-white/40 px-6 py-3 text-sm"
            >
              Shop unstitched
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-3xl">Shop by edit</h2>
        <p className="mt-2 max-w-xl text-[var(--color-secondary)]">
          One path per mood — no card soup, just the clothes.
        </p>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {collections.map((c) => (
            <Link
              key={c.slug}
              href={`/collections/${c.slug}`}
              className="cursor-pointer border-b border-[var(--color-border)] py-6 transition hover:border-[var(--color-accent)]"
            >
              <h3 className="text-2xl">{c.title}</h3>
              <p className="mt-2 text-sm text-[var(--color-secondary)]">{c.intro}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20">
        <div className="mb-8 flex items-end justify-between">
          <h2 className="text-3xl">New in</h2>
          <Link href="/collections/ready-to-wear" className="text-sm underline">
            View all
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
          {products.results.slice(0, 8).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
}
