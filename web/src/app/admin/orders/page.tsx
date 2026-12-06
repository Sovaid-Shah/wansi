"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { Card, EmptyState, PageHeader, Pager, SearchBox, Skeleton, StatusBadge, td, th } from "@/components/admin/ui";
import { formatDate, formatPkr, ORDER_STATUSES, STATUS_LABEL } from "@/lib/format";
import { staff, type Paginated, type StaffOrderRow } from "@/lib/staff";

export default function OrdersPage() {
  return (
    <Suspense fallback={<Skeleton />}>
      <Orders />
    </Suspense>
  );
}

function Orders() {
  const router = useRouter();
  const sp = useSearchParams();
  const status = sp.get("status") || "";
  const q = sp.get("q") || "";
  const page = Number(sp.get("page") || 1);
  const [data, setData] = useState<Paginated<StaffOrderRow> | null>(null);

  const setParam = useCallback(
    (patch: Record<string, string>) => {
      const next = new URLSearchParams(sp.toString());
      Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
      if (!("page" in patch)) next.delete("page");
      router.replace(`/admin/orders?${next.toString()}`);
    },
    [router, sp]
  );

  useEffect(() => {
    setData(null);
    const qs = new URLSearchParams();
    if (status) qs.set("status", status);
    if (q) qs.set("search", q);
    if (page > 1) qs.set("page", String(page));
    staff.get<Paginated<StaffOrderRow>>(`/orders/?${qs}`).then(setData).catch(() => setData({ count: 0, next: null, previous: null, results: [] }));
  }, [status, q, page]);

  return (
    <div>
      <PageHeader title="Orders" subtitle="Confirm, pack and ship. Every status change is logged on the order timeline." />
      <div className="no-scrollbar -mx-4 mb-4 flex gap-1 overflow-x-auto px-4 md:mx-0 md:px-0">
        {["", ...ORDER_STATUSES].map((s) => (
          <button
            key={s || "all"}
            type="button"
            onClick={() => setParam({ status: s })}
            aria-pressed={status === s}
            className={`min-h-10 shrink-0 cursor-pointer px-4 text-[13px] ${status === s ? "bg-ink text-white" : "bg-paper text-ink-soft hover:text-ink"}`}
          >
            {s ? STATUS_LABEL[s] : "All"}
          </button>
        ))}
      </div>
      <Card pad={false}>
        <div className="border-b border-line p-4">
          <SearchBox value={q} onChange={(v) => setParam({ q: v })} placeholder="Search number, name, phone, tracking…" />
        </div>
        {!data ? (
          <Skeleton />
        ) : data.results.length === 0 ? (
          <EmptyState icon="receipt" title="No orders here" body={q ? "Try a different search." : "Orders in this status will show up here."} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px]">
                <thead className="border-b border-line bg-ivory">
                  <tr>
                    <th className={th}>Order</th>
                    <th className={th}>Date</th>
                    <th className={th}>Customer</th>
                    <th className={th}>City</th>
                    <th className={th}>Items</th>
                    <th className={th}>Status</th>
                    <th className={`${th} text-right`}>Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.results.map((o) => (
                    <tr key={o.order_number} className="cursor-pointer hover:bg-ivory" onClick={() => router.push(`/admin/orders/${o.order_number}`)}>
                      <td className={td}>
                        <Link href={`/admin/orders/${o.order_number}`} className="font-medium text-plum hover:underline" onClick={(e) => e.stopPropagation()}>
                          {o.order_number}
                        </Link>
                        <p className="text-[11px] uppercase tracking-wide text-ink-faint">{o.payment_method}</p>
                      </td>
                      <td className={`${td} text-ink-soft`}>{formatDate(o.created_at, true)}</td>
                      <td className={td}>
                        {o.customer_name}
                        <p className="text-[12px] text-ink-faint">{o.customer_phone}</p>
                      </td>
                      <td className={td}>{o.city}</td>
                      <td className={`${td} tabular-nums`}>{o.item_count ?? 0}</td>
                      <td className={td}>
                        <StatusBadge status={o.status} />
                      </td>
                      <td className={`${td} text-right font-medium tabular-nums`}>{formatPkr(o.total)}</td>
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
