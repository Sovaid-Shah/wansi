"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { Card, EmptyState, PageHeader, Pager, SearchBox, Skeleton, StatusBadge, btn, td, th } from "@/components/admin/ui";
import { Icon } from "@/components/Icon";
import { formatDate, formatPkr } from "@/lib/format";
import { staff, type Paginated, type StaffProductRow } from "@/lib/staff";

export default function ProductsPage() {
  return (
    <Suspense fallback={<Skeleton />}>
      <Products />
    </Suspense>
  );
}

function Products() {
  const router = useRouter();
  const sp = useSearchParams();
  const status = sp.get("status") || "";
  const q = sp.get("q") || "";
  const page = Number(sp.get("page") || 1);
  const collection = sp.get("collection") || "";
  const [data, setData] = useState<Paginated<StaffProductRow> | null>(null);

  const setParam = useCallback(
    (patch: Record<string, string>) => {
      const next = new URLSearchParams(sp.toString());
      Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
      if (!("page" in patch)) next.delete("page");
      router.replace(`/admin/products?${next}`);
    },
    [router, sp]
  );

  useEffect(() => {
    setData(null);
    const qs = new URLSearchParams();
    if (status) qs.set("status", status);
    if (q) qs.set("search", q);
    if (page > 1) qs.set("page", String(page));
    if (collection) qs.set("collection", collection);
    staff.get<Paginated<StaffProductRow>>(`/products/?${qs}`).then(setData).catch(() => setData({ count: 0, next: null, previous: null, results: [] }));
  }, [status, q, page, collection]);

  return (
    <div>
      <PageHeader
        title="Products"
        subtitle="Live products show on the store. Drafts and hidden products don’t."
        actions={
          <Link href="/admin/products/new" className={btn.primary}>
            <Icon name="plus" size={14} /> Add product
          </Link>
        }
      />
      <Card pad={false}>
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
          <SearchBox value={q} onChange={(v) => setParam({ q: v })} placeholder="Search title, fabric or SKU…" />
          <div className="flex gap-1">
            {[
              ["", "All"],
              ["live", "Live"],
              ["draft", "Draft"],
              ["hidden", "Hidden"],
            ].map(([v, l]) => (
              <button
                key={v}
                type="button"
                onClick={() => setParam({ status: v })}
                aria-pressed={status === v}
                className={`min-h-10 cursor-pointer px-3 text-[13px] ${status === v ? "bg-ink text-white" : "text-ink-soft hover:bg-sand"}`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
        {!data ? (
          <Skeleton />
        ) : data.results.length === 0 ? (
          <EmptyState
            icon="shirt"
            title={q || status ? "No products match" : "No products yet"}
            body={q || status ? "Try another search or filter." : "Add your first piece to start selling."}
            action={
              <Link href="/admin/products/new" className={btn.primary}>
                Add product
              </Link>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px]">
                <thead className="border-b border-line bg-ivory">
                  <tr>
                    <th className={th}>Product</th>
                    <th className={th}>Status</th>
                    <th className={th}>Stock</th>
                    <th className={th}>Price</th>
                    <th className={th}>Collections</th>
                    <th className={th}>Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.results.map((p) => (
                    <tr key={p.id} className="cursor-pointer hover:bg-ivory" onClick={() => router.push(`/admin/products/${p.id}`)}>
                      <td className={td}>
                        <div className="flex items-center gap-3">
                          <span className="relative h-14 w-11 shrink-0 bg-sand">
                            {p.image && <Image src={p.image} alt="" fill sizes="44px" className="object-cover" />}
                          </span>
                          <div className="min-w-0">
                            <Link href={`/admin/products/${p.id}`} onClick={(e) => e.stopPropagation()} className="font-medium text-ink hover:text-plum">
                              {p.title}
                            </Link>
                            <p className="mt-0.5 text-[12px] tabular-nums text-ink-soft md:hidden">
                              {formatPkr(p.min_price)} · {p.total_stock ?? 0} in stock
                            </p>
                            <p className="text-[12px] capitalize text-ink-faint">
                              {p.fabric} · {p.piece_count} pc · {p.variant_count} variants
                              {p.is_featured && " · ★ featured"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className={td}>
                        <StatusBadge status={p.status} label={p.status} />
                      </td>
                      <td className={`${td} tabular-nums`}>
                        <span className={(p.total_stock ?? 0) === 0 ? "text-danger" : (p.total_stock ?? 0) <= 5 ? "text-warning" : ""}>
                          {p.total_stock ?? 0} in stock
                        </span>
                      </td>
                      <td className={`${td} tabular-nums`}>{formatPkr(p.min_price)}</td>
                      <td className={`${td} text-[13px] text-ink-soft`}>{p.collections.join(", ") || "—"}</td>
                      <td className={`${td} text-[13px] text-ink-soft`}>{formatDate(p.updated_at)}</td>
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
