"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ProductCard } from "@/lib/api";
import { api } from "@/lib/client";
import { Icon } from "./Icon";
import { Price } from "./Price";

const POPULAR = ["Lawn", "Khaddar", "Velvet", "3 piece", "Dupatta", "Linen"];

export function SearchOverlay({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<ProductCard[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setResults([]);
      return;
    }
    setLoading(true);
    const id = setTimeout(() => {
      api<{ results: ProductCard[] }>(`/search/?q=${encodeURIComponent(term)}`, { auth: false })
        .then((r) => setResults(r.results.slice(0, 6)))
        .catch(() => setResults([]))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(id);
  }, [q]);

  const submit = (term: string) => {
    if (!term.trim()) return;
    onClose();
    router.push(`/search?q=${encodeURIComponent(term.trim())}`);
  };

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Search">
      <button type="button" aria-label="Close search" className="animate-fade absolute inset-0 bg-ink/40" onClick={onClose} />
      <div className="animate-fade-up relative bg-ivory shadow-xl">
        <div className="mx-auto max-w-4xl px-4 pb-8 pt-6 md:px-8">
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              submit(q);
            }}
            className="flex items-center gap-3 border-b border-ink pb-3"
          >
            <Icon name="search" size={22} />
            <label htmlFor="site-search" className="sr-only">
              Search products
            </label>
            <input
              id="site-search"
              ref={inputRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search lawn, khaddar, dupatta…"
              autoComplete="off"
              className="min-h-11 flex-1 bg-transparent font-display text-2xl outline-none placeholder:text-ink-faint md:text-3xl"
            />
            <button type="button" onClick={onClose} aria-label="Close search" className="flex h-11 w-11 cursor-pointer items-center justify-center">
              <Icon name="x" size={22} />
            </button>
          </form>

          {q.trim().length < 2 ? (
            <div className="mt-6">
              <p className="eyebrow mb-3 text-ink-soft">Popular searches</p>
              <div className="flex flex-wrap gap-2">
                {POPULAR.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => submit(term)}
                    className="min-h-10 cursor-pointer border border-line px-4 text-[13px] transition hover:border-ink"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-6" aria-live="polite">
              {loading && results.length === 0 ? (
                <p className="text-sm text-ink-soft">Searching…</p>
              ) : results.length === 0 ? (
                <p className="text-sm text-ink-soft">No pieces match “{q}”. Try a fabric or colour.</p>
              ) : (
                <>
                  <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    {results.map((p) => (
                      <li key={p.id}>
                        <Link href={`/products/${p.slug}`} onClick={onClose} className="flex gap-3">
                          <span className="relative h-20 w-16 shrink-0 overflow-hidden bg-sand">
                            {p.primary_image && <Image src={p.primary_image} alt="" fill sizes="64px" className="object-cover" />}
                          </span>
                          <span className="min-w-0">
                            <span className="line-clamp-2 block text-[13px] text-ink">{p.title}</span>
                            <Price price={p.price} compare={p.compare_at_price} />
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <button type="button" onClick={() => submit(q)} className="btn btn-outline mt-6">
                    See all results
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
