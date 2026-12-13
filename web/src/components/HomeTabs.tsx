"use client";

import { useState } from "react";
import type { ProductCard as PC } from "@/lib/api";
import { ProductRail } from "./ProductRail";
import { SectionTitle } from "./SectionTitle";

export function HomeTabs({
  title,
  subtitle,
  tabs,
}: {
  title: string;
  subtitle?: string;
  tabs: { key: string; label: string; products: PC[] }[];
}) {
  const visible = tabs.filter((t) => t.products.length > 0);
  const [active, setActive] = useState(visible[0]?.key);
  const current = visible.find((t) => t.key === active) ?? visible[0];
  if (!current) return <p className="text-ink-soft">New pieces are on their way.</p>;
  return (
    <div>
      <SectionTitle
        title={title}
        subtitle={subtitle}
        action={
          <div role="tablist" aria-label={title} className="hidden gap-7 pb-1 md:flex">
            {visible.map((t) => (
              <Tab key={t.key} active={t.key === current.key} onClick={() => setActive(t.key)}>
                {t.label}
              </Tab>
            ))}
          </div>
        }
      />
      <div role="tablist" aria-label={title} className="no-scrollbar -mx-4 mt-6 flex gap-7 overflow-x-auto px-4 md:hidden">
        {visible.map((t) => (
          <Tab key={t.key} active={t.key === current.key} onClick={() => setActive(t.key)}>
            {t.label}
          </Tab>
        ))}
      </div>
      <div role="tabpanel" key={current.key} className="animate-fade mt-10">
        <ProductRail products={current.products} label={current.label} />
      </div>
    </div>
  );
}

function Tab({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      role="tab"
      type="button"
      aria-selected={active}
      onClick={onClick}
      className={`min-h-11 shrink-0 cursor-pointer border-b-2 text-[12px] font-medium uppercase tracking-[0.16em] transition ${
        active ? "border-plum text-ink" : "border-transparent text-ink-faint hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}
