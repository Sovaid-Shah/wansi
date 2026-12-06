"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { Card, EmptyState, PageHeader, Pager, SearchBox, Skeleton, td, th, useToast } from "@/components/admin/ui";
import { Icon } from "@/components/Icon";
import { formatPkr } from "@/lib/format";
import { staff, type Paginated, type StaffVariant } from "@/lib/staff";

export default function InventoryPage() {
  return (
    <Suspense fallback={<Skeleton />}>
      <Inventory />
    </Suspense>
  );
}

function Inventory() {
  const router = useRouter();
  const sp = useSearchParams();
  const toast = useToast();
  const low = sp.get("low") === "1";
  const q = sp.get("q") || "";
  const page = Number(sp.get("page") || 1);
  const [data, setData] = useState<Paginated<StaffVariant> | null>(null);
  const [drafts, setDrafts] = useState<Record<number, string>>({});

  const setParam = useCallback(
    (patch: Record<string, string>) => {
      const next = new URLSearchParams(sp.toString());
      Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
      if (!("page" in patch)) next.delete("page");
      router.replace(`/admin/inventory?${next}`);
    },
    [router, sp]
  );

  useEffect(() => {
    setData(null);
    const qs = new URLSearchParams();
    if (low) qs.set("low", "1");
    if (q) qs.set("search", q);
    if (page > 1) qs.set("page", String(page));
    staff.get<Paginated<StaffVariant>>(`/variants/?${qs}`).then(setData).catch(() => setData({ count: 0, next: null, previous: null, results: [] }));
  }, [low, q, page]);

  const update = (v: StaffVariant) => setData((d) => (d ? { ...d, results: d.results.map((x) => (x.id === v.id ? v : x)) } : d));

  const adjust = async (id: number, delta: number) => {
    try {
      update(await staff.post<StaffVariant>(`/variants/${id}/adjust/`, { delta }));
    } catch {
      toast("Couldn’t update stock", "error");
    }
  };

  const setExact = async (v: StaffVariant) => {
    const raw = drafts[v.id];
    if (raw === undefined || raw === String(v.stock)) return;
    try {
      update(await staff.patch<StaffVariant>(`/variants/${v.id}/`, { stock: Number(raw || 0) }));
      setDrafts((d) => {
        const next = { ...d };
        delete next[v.id];
        return next;
      });
      toast(`${v.sku} set to ${raw}`);
    } catch {
      toast("Couldn’t update stock", "error");
    }
  };

  return (
    <div>
      <PageHeader title="Inventory" subtitle="Stock per size and colour. Orders reduce stock automatically; cancellations put it back." />
      <Card pad={false}>
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
          <SearchBox value={q} onChange={(v) => setParam({ q: v })} placeholder="Search SKU, product, colour…" />
          <button
            type="button"
            aria-pressed={low}
            onClick={() => setParam({ low: low ? "" : "1" })}
            className={`inline-flex min-h-10 cursor-pointer items-center gap-2 px-3 text-[13px] ${low ? "bg-warning-tint text-warning" : "text-ink-soft hover:bg-sand"}`}
          >
            <Icon name="alert" size={15} /> Low stock only
          </button>
        </div>
        {!data ? (
          <Skeleton />
        ) : data.results.length === 0 ? (
          <EmptyState icon="warehouse" title={low ? "Nothing running low" : "No variants found"} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px]">
                <thead className="border-b border-line bg-ivory">
                  <tr>
                    <th className={th}>Product</th>
                    <th className={th}>Variant</th>
                    <th className={th}>SKU</th>
                    <th className={th}>Price</th>
                    <th className={th}>Stock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.results.map((v) => (
                    <tr key={v.id} className={v.is_active ? "" : "opacity-50"}>
                      <td className={td}>
                        <Link href={`/admin/products/${v.product_id}`} className="hover:text-plum">
                          {v.product_title}
                        </Link>
                      </td>
                      <td className={td}>
                        <span className="inline-flex items-center gap-2">
                          <span className="h-3.5 w-3.5 rounded-full ring-1 ring-line-strong" style={{ background: v.color_hex }} />
                          {[v.color, v.size].filter(Boolean).join(" / ")}
                        </span>
                      </td>
                      <td className={`${td} font-mono text-[12px] text-ink-soft`}>{v.sku}</td>
                      <td className={`${td} tabular-nums`}>{formatPkr(v.price)}</td>
                      <td className={td}>
                        <div className="flex items-center gap-1">
                          <button type="button" onClick={() => adjust(v.id, -1)} disabled={v.stock <= 0} aria-label={`Remove one from ${v.sku}`} className="flex h-9 w-9 cursor-pointer items-center justify-center border border-line hover:border-ink disabled:opacity-40">
                            <Icon name="minus" size={14} />
                          </button>
                          <input
                            aria-label={`Stock for ${v.sku}`}
                            inputMode="numeric"
                            value={drafts[v.id] ?? String(v.stock)}
                            onChange={(e) => setDrafts({ ...drafts, [v.id]: e.target.value.replace(/\D/g, "") })}
                            onBlur={() => setExact(v)}
                            onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                            className={`h-9 w-16 border border-line text-center text-[14px] tabular-nums focus:border-plum focus:outline-none ${v.stock === 0 ? "text-danger" : v.stock <= 3 ? "text-warning" : ""}`}
                          />
                          <button type="button" onClick={() => adjust(v.id, 1)} aria-label={`Add one to ${v.sku}`} className="flex h-9 w-9 cursor-pointer items-center justify-center border border-line hover:border-ink">
                            <Icon name="plus" size={14} />
                          </button>
                          <button type="button" onClick={() => adjust(v.id, 10)} className="ml-1 h-9 cursor-pointer px-2 text-[12px] text-ink-soft hover:text-ink">
                            +10
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager page={page} count={data.count} onPage={(p) => setParam({ page: String(p) })} />
          </>
        )}
      </Card>
    </div>
  );
}
