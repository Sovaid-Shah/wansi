"use client";

import { useState } from "react";
import type { ProductCard as PC } from "@/lib/api";
import { ProductRail } from "./ProductRail";

export function HomeTabs({ tabs }: { tabs: { key: string; label: string; products: PC[] }[] }) {
  const visible = tabs.filter((t) => t.products.length > 0);
  const [active, setActive] = useState(visible[0]?.key);
  const current = visible.find((t) => t.key === active) ?? visible[0];
  if (!current) return <p className="mt-10 text-center text-ink-soft">New pieces are on their way.</p>;
  return (
    <div className="mt-10">
      <div role="tablist" aria-label="New arrivals" className="mb-10 flex justify-center gap-8">
        {visible.map((t) => (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={t.key === current.key}
            onClick={() => setActive(t.key)}
            className={`min-h-11 cursor-pointer border-b pb-1 text-[12px] font-medium uppercase tracking-[0.2em] transition ${
              t.key === current.key ? "border-ink text-ink" : "border-transparent text-ink-faint hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" key={current.key} className="animate-fade">
        <ProductRail products={current.products} label={current.label} />
      </div>
    </div>
  );
}
