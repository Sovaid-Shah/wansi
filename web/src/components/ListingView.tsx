import Link from "next/link";
import type { Facets, Listing } from "@/lib/api";
import { Breadcrumbs } from "./Breadcrumbs";
import { ActiveFilters, FilterSidebar, MobileFilterButton, SortSelect } from "./Filters";
import { ProductCard } from "./ProductCard";

export const FILTER_KEYS = ["fabric", "size", "color", "piece_count", "in_stock", "min_price", "max_price", "ordering", "page"];
const PAGE_SIZE = 24;

export function pickFilters(sp: Record<string, string | string[] | undefined>) {
  const out: Record<string, string> = {};
  for (const k of FILTER_KEYS) {
    const v = sp[k];
    if (typeof v === "string" && v) out[k] = v;
  }
  return out;
}

export function ListingView({
  title,
  intro,
  description,
  crumbs,
  listing,
  facets,
  basePath,
  params,
}: {
  title: string;
  intro?: string;
  description?: string;
  crumbs: { label: string; href?: string }[];
  listing: Listing;
  facets: Facets;
  basePath: string;
  params: Record<string, string>;
}) {
  const page = Number(params.page || 1);
  const pages = Math.max(1, Math.ceil(listing.count / PAGE_SIZE));
  const pageHref = (n: number) => {
    const qs = new URLSearchParams({ ...params, page: String(n) });
    if (n === 1) qs.delete("page");
    const s = qs.toString();
    return `${basePath}${s ? `?${s}` : ""}`;
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-8 md:px-8">
      <Breadcrumbs items={crumbs} />
      <header className="mx-auto mt-8 max-w-2xl text-center">
        <h1 className="text-[42px] md:text-[56px]">{title}</h1>
        {intro && <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">{intro}</p>}
      </header>

      <div className="sticky top-16 z-20 -mx-4 mt-10 flex items-center justify-between gap-4 border-y border-line bg-ivory/95 px-4 py-2 backdrop-blur md:static md:mx-0 md:bg-transparent md:px-0 md:backdrop-blur-none">
        <MobileFilterButton facets={facets} basePath={basePath} params={params} />
        <p className="hidden text-[13px] text-ink-soft md:block" aria-live="polite">
          {listing.count} {listing.count === 1 ? "piece" : "pieces"}
        </p>
        <SortSelect basePath={basePath} params={params} />
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[230px_1fr]">
        <aside className="hidden lg:block" aria-label="Filters">
          <FilterSidebar facets={facets} basePath={basePath} params={params} />
        </aside>
        <div>
          <ActiveFilters basePath={basePath} params={params} />
          {listing.results.length === 0 ? (
            <div className="flex flex-col items-center py-24 text-center">
              <p className="font-display text-3xl">Nothing matches just yet</p>
              <p className="mt-3 max-w-sm text-ink-soft">Try removing a filter, or browse everything that’s new.</p>
              <div className="mt-6 flex gap-3">
                <Link href={basePath} className="btn btn-outline">
                  Clear filters
                </Link>
                <Link href="/shop" className="btn btn-primary">
                  Shop new in
                </Link>
              </div>
            </div>
          ) : (
            <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6">
              {listing.results.map((p, i) => (
                <li key={p.id}>
                  <ProductCard product={p} priority={i < 3} sizes="(max-width:768px) 50vw, (max-width:1280px) 30vw, 300px" />
                </li>
              ))}
            </ul>
          )}

          {pages > 1 && (
            <nav aria-label="Pagination" className="mt-16 flex items-center justify-center gap-2">
              {page > 1 && (
                <Link href={pageHref(page - 1)} className="btn btn-outline min-h-11 px-4" aria-label="Previous page">
                  Prev
                </Link>
              )}
              {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                <Link
                  key={n}
                  href={pageHref(n)}
                  aria-current={n === page ? "page" : undefined}
                  className={`flex h-11 w-11 items-center justify-center text-[14px] ${
                    n === page ? "bg-ink text-white" : "text-ink hover:bg-sand"
                  }`}
                >
                  {n}
                </Link>
              ))}
              {page < pages && (
                <Link href={pageHref(page + 1)} className="btn btn-outline min-h-11 px-4" aria-label="Next page">
                  Next
                </Link>
              )}
            </nav>
          )}

          {description && (
            <div className="mt-20 max-w-2xl border-t border-line pt-8 text-[14px] leading-relaxed text-ink-soft">
              <p>{description}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
