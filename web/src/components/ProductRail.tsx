"use client";

import { useRef } from "react";
import type { ProductCard as PC } from "@/lib/api";
import { Icon } from "./Icon";
import { ProductCard } from "./ProductCard";

/** Horizontal scroll-snap rail with arrow controls on desktop, swipe on mobile. */
export function ProductRail({ products, label }: { products: PC[]; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };
  if (!products.length) return null;
  return (
    <div className="relative">
      <div
        ref={ref}
        role="region"
        aria-label={label}
        className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 scroll-px-4 md:mx-0 md:scroll-px-0 md:gap-6 md:px-0"
      >
        {products.map((p) => (
          <div key={p.id} className="w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-[calc(25%-18px)]">
            <ProductCard product={p} />
          </div>
        ))}
      </div>
      {products.length > 4 && (
        <div className="pointer-events-none absolute inset-y-0 -left-5 -right-5 hidden items-center justify-between lg:flex">
          <button
            type="button"
            onClick={() => scroll(-1)}
            aria-label="Previous"
            className="pointer-events-auto -mt-16 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-line bg-white shadow-sm transition hover:border-ink"
          >
            <Icon name="chevron-left" size={18} />
          </button>
          <button
            type="button"
            onClick={() => scroll(1)}
            aria-label="Next"
            className="pointer-events-auto -mt-16 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-line bg-white shadow-sm transition hover:border-ink"
          >
            <Icon name="chevron-right" size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
