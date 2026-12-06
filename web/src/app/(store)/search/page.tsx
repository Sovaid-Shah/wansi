import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { API_URL, type ProductCard as PC } from "@/lib/api";

export const metadata: Metadata = { title: "Search", robots: { index: false } };

type Props = { searchParams: Promise<{ q?: string }> };

const POPULAR = ["Lawn", "Khaddar", "Velvet", "Linen", "Dupatta", "3 piece"];

export default async function SearchPage({ searchParams }: Props) {
  const { q = "" } = await searchParams;
  let results: PC[] = [];
  if (q) {
    const res = await fetch(`${API_URL}/search/?q=${encodeURIComponent(q)}`, { next: { revalidate: 30 } }).catch(() => null);
    if (res?.ok) results = (await res.json()).results || [];
  }
  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-12 md:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-[42px] md:text-[52px]">{q ? `“${q}”` : "Search"}</h1>
        {q && (
          <p className="mt-2 text-ink-soft" aria-live="polite">
            {results.length} {results.length === 1 ? "piece" : "pieces"} found
          </p>
        )}
        <form role="search" className="mt-8 flex border-b border-ink">
          <label htmlFor="q" className="sr-only">
            Search
          </label>
          <input
            id="q"
            name="q"
            defaultValue={q}
            placeholder="Fabric, piece, colour…"
            className="min-h-12 flex-1 bg-transparent text-lg outline-none placeholder:text-ink-faint"
          />
          <button type="submit" className="eyebrow cursor-pointer px-3">
            Search
          </button>
        </form>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {POPULAR.map((t) => (
            <Link key={t} href={`/search?q=${encodeURIComponent(t)}`} className="min-h-10 border border-line px-4 py-2 text-[13px] hover:border-ink">
              {t}
            </Link>
          ))}
        </div>
      </div>
      {q && results.length === 0 ? (
        <div className="py-20 text-center">
          <p className="font-display text-2xl">No pieces match that search</p>
          <p className="mt-2 text-ink-soft">Try a fabric like “lawn” or a colour like “navy”.</p>
          <Link href="/shop" className="btn btn-primary mt-6">
            Browse new in
          </Link>
        </div>
      ) : (
        <ul className="mt-14 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">
          {results.map((p) => (
            <li key={p.id}>
              <ProductCard product={p} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
