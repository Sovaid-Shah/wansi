"use client";

import { Portal } from "./Portal";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Facets } from "@/lib/api";
import { Icon } from "./Icon";

type Props = { facets: Facets; basePath: string; params: Record<string, string> };

const SORTS = [
  { value: "", label: "Newest" },
  { value: "min_price", label: "Price: low to high" },
  { value: "-min_price", label: "Price: high to low" },
  { value: "title", label: "Name: A to Z" },
];

const LABELS: Record<string, string> = {
  fabric: "Fabric",
  size: "Size",
  color: "Colour",
  piece_count: "Pieces",
  in_stock: "Availability",
  min_price: "From",
  max_price: "Up to",
};

function useNavigate(basePath: string, params: Record<string, string>) {
  const router = useRouter();
  return (patch: Record<string, string | null>) => {
    const next = { ...params, ...patch };
    delete next.page;
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(next)) if (v) qs.set(k, v);
    const s = qs.toString();
    router.push(`${basePath}${s ? `?${s}` : ""}`, { scroll: false });
  };
}

export function SortSelect({ basePath, params }: Omit<Props, "facets">) {
  const go = useNavigate(basePath, params);
  return (
    <label className="flex items-center gap-2 text-[13px]">
      <span className="text-ink-soft">Sort</span>
      <select
        value={params.ordering || ""}
        onChange={(e) => go({ ordering: e.target.value || null })}
        className="min-h-11 cursor-pointer bg-transparent pr-1 text-[13px] font-medium text-ink outline-none"
      >
        {SORTS.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function Group({ title, children, defaultOpen = true }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-line py-4">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex min-h-9 w-full cursor-pointer items-center justify-between text-left"
      >
        <span className="eyebrow text-ink">{title}</span>
        <Icon name={open ? "minus" : "plus"} size={14} />
      </button>
      {open && <div className="pt-3">{children}</div>}
    </div>
  );
}

export function FilterSidebar({ facets, basePath, params, onDone }: Props & { onDone?: () => void }) {
  const go = useNavigate(basePath, params);
  const set = (k: string, v: string) => {
    go({ [k]: params[k] === v ? null : v });
    onDone?.();
  };
  const [min, setMin] = useState(params.min_price || "");
  const [max, setMax] = useState(params.max_price || "");
  useEffect(() => {
    setMin(params.min_price || "");
    setMax(params.max_price || "");
  }, [params.min_price, params.max_price]);

  return (
    <div className="text-[14px]">
      {facets.fabrics.length > 0 && (
        <Group title="Fabric">
          <ul className="space-y-1">
            {facets.fabrics.map((f) => (
              <li key={f}>
                <button
                  type="button"
                  onClick={() => set("fabric", f)}
                  aria-pressed={params.fabric === f}
                  className="flex min-h-9 w-full cursor-pointer items-center gap-3 text-left capitalize"
                >
                  <span className={`flex h-4 w-4 items-center justify-center border ${params.fabric === f ? "border-plum bg-plum text-white" : "border-line-strong"}`}>
                    {params.fabric === f && <Icon name="check" size={11} strokeWidth={2.5} />}
                  </span>
                  {f}
                </button>
              </li>
            ))}
          </ul>
        </Group>
      )}
      {facets.sizes.length > 0 && (
        <Group title="Size">
          <div className="flex flex-wrap gap-2">
            {facets.sizes.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => set("size", s)}
                aria-pressed={params.size === s}
                className={`h-10 min-w-10 cursor-pointer border px-2 text-[13px] transition ${
                  params.size === s ? "border-ink bg-ink text-white" : "border-line-strong hover:border-ink"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </Group>
      )}
      {facets.colors.length > 0 && (
        <Group title="Colour">
          <div className="grid grid-cols-2 gap-1">
            {facets.colors.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => set("color", c.name)}
                aria-pressed={params.color === c.name}
                className="flex min-h-9 cursor-pointer items-center gap-2 text-left"
              >
                <span
                  className={`h-5 w-5 rounded-full ring-1 ring-offset-2 ${params.color === c.name ? "ring-ink" : "ring-line-strong"}`}
                  style={{ background: c.hex }}
                />
                <span className="text-[13px]">{c.name}</span>
              </button>
            ))}
          </div>
        </Group>
      )}
      {facets.piece_counts.length > 0 && (
        <Group title="Pieces">
          <div className="flex flex-wrap gap-2">
            {facets.piece_counts.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => set("piece_count", String(n))}
                aria-pressed={params.piece_count === String(n)}
                className={`min-h-10 cursor-pointer border px-3 text-[13px] ${
                  params.piece_count === String(n) ? "border-ink bg-ink text-white" : "border-line-strong hover:border-ink"
                }`}
              >
                {n === 1 ? "1 piece" : `${n} piece`}
              </button>
            ))}
          </div>
        </Group>
      )}
      <Group title="Price (Rs.)" defaultOpen={!!(params.min_price || params.max_price)}>
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            go({ min_price: min || null, max_price: max || null });
            onDone?.();
          }}
        >
          <label className="flex-1">
            <span className="sr-only">Minimum price</span>
            <input value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder="Min" className="field min-h-10 px-2 text-[13px]" />
          </label>
          <label className="flex-1">
            <span className="sr-only">Maximum price</span>
            <input value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder="Max" className="field min-h-10 px-2 text-[13px]" />
          </label>
          <button type="submit" className="flex h-10 w-10 cursor-pointer items-center justify-center bg-ink text-white" aria-label="Apply price">
            <Icon name="arrow-right" size={16} />
          </button>
        </form>
      </Group>
      <Group title="Availability">
        <button
          type="button"
          onClick={() => set("in_stock", "true")}
          aria-pressed={params.in_stock === "true"}
          className="flex min-h-9 cursor-pointer items-center gap-3"
        >
          <span className={`flex h-4 w-4 items-center justify-center border ${params.in_stock === "true" ? "border-plum bg-plum text-white" : "border-line-strong"}`}>
            {params.in_stock === "true" && <Icon name="check" size={11} strokeWidth={2.5} />}
          </span>
          In stock only
        </button>
      </Group>
    </div>
  );
}

export function ActiveFilters({ basePath, params }: Omit<Props, "facets">) {
  const go = useNavigate(basePath, params);
  const active = Object.entries(params).filter(([k]) => k in LABELS);
  if (!active.length) return null;
  return (
    <div className="mb-6 flex flex-wrap items-center gap-2">
      {active.map(([k, v]) => (
        <button
          key={k}
          type="button"
          onClick={() => go({ [k]: null })}
          className="inline-flex min-h-9 cursor-pointer items-center gap-2 bg-sand px-3 text-[12px] capitalize hover:bg-sand-deep"
          aria-label={`Remove filter ${LABELS[k]}: ${v}`}
        >
          {LABELS[k]}: {k === "in_stock" ? "In stock" : k.endsWith("price") ? `Rs. ${Number(v).toLocaleString()}` : v}
          <Icon name="x" size={12} />
        </button>
      ))}
      <button
        type="button"
        onClick={() => go(Object.fromEntries(active.map(([k]) => [k, null])))}
        className="min-h-9 cursor-pointer px-2 text-[12px] underline underline-offset-4"
      >
        Clear all
      </button>
    </div>
  );
}

export function MobileFilterButton(props: Props) {
  const [open, setOpen] = useState(false);
  const count = Object.keys(props.params).filter((k) => k in LABELS).length;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex min-h-11 cursor-pointer items-center gap-2 text-[12px] font-medium uppercase tracking-[0.18em] lg:hidden"
      >
        <Icon name="filter" size={18} /> Filter {count > 0 && `(${count})`}
      </button>
      {open && (
        <Portal>
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <button type="button" aria-label="Close filters" className="animate-fade absolute inset-0 bg-ink/40" onClick={() => setOpen(false)} />
          <div className="animate-slide-left absolute inset-y-0 left-0 flex w-[88%] max-w-sm flex-col bg-ivory">
            <div className="flex h-16 items-center justify-between border-b border-line px-5">
              <p className="font-display text-2xl">Filter</p>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close filters" className="flex h-11 w-11 cursor-pointer items-center justify-center">
                <Icon name="x" size={22} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5">
              <FilterSidebar {...props} onDone={() => setOpen(false)} />
            </div>
          </div>
        </div>
        </Portal>
      )}
    </>
  );
}
