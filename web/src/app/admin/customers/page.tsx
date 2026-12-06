"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Card, Drawer, EmptyState, PageHeader, SearchBox, Skeleton, StatusBadge, td, th } from "@/components/admin/ui";
import { formatDate, formatPkr } from "@/lib/format";
import { staff, type Customer, type StaffOrderRow } from "@/lib/staff";

export default function CustomersPage() {
  const [q, setQ] = useState("");
  const [data, setData] = useState<{ results: Customer[]; accounts: number } | null>(null);
  const [open, setOpen] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<StaffOrderRow[] | null>(null);

  useEffect(() => {
    setData(null);
    staff.get<{ results: Customer[]; accounts: number }>(`/customers/?q=${encodeURIComponent(q)}`).then(setData).catch(() => setData({ results: [], accounts: 0 }));
  }, [q]);

  useEffect(() => {
    if (!open) return;
    setOrders(null);
    staff.get<StaffOrderRow[]>(`/customers/orders/?phone=${encodeURIComponent(open.phone)}`).then(setOrders).catch(() => setOrders([]));
  }, [open]);

  return (
    <div>
      <PageHeader
        title="Customers"
        subtitle={data ? `Grouped by mobile number, since most COD shoppers check out as guests · ${data.accounts} registered accounts` : undefined}
      />
      <Card pad={false}>
        <div className="border-b border-line p-4">
          <SearchBox value={q} onChange={setQ} placeholder="Search name, phone or email…" />
        </div>
        {!data ? (
          <Skeleton />
        ) : data.results.length === 0 ? (
          <EmptyState icon="users" title="No customers yet" body="Customers appear after their first order." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead className="border-b border-line bg-ivory">
                <tr>
                  <th className={th}>Customer</th>
                  <th className={th}>City</th>
                  <th className={th}>Orders</th>
                  <th className={th}>Spent</th>
                  <th className={th}>Last order</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.results.map((c) => (
                  <tr key={c.phone} className="cursor-pointer hover:bg-ivory" onClick={() => setOpen(c)}>
                    <td className={td}>
                      <button type="button" className="cursor-pointer text-left font-medium hover:text-plum">
                        {c.name}
                      </button>
                      <p className="text-[12px] text-ink-faint">
                        {c.phone}
                        {c.email && ` · ${c.email}`}
                        {c.registered && <span className="ml-2 text-success">● account</span>}
                      </p>
                    </td>
                    <td className={td}>{c.city}</td>
                    <td className={`${td} tabular-nums`}>{c.orders}</td>
                    <td className={`${td} font-medium tabular-nums`}>{formatPkr(c.spent)}</td>
                    <td className={`${td} text-ink-soft`}>{formatDate(c.last_order)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {open && (
        <Drawer title={open.name} onClose={() => setOpen(null)}>
          <dl className="grid grid-cols-2 gap-4 text-[14px]">
            <div>
              <dt className="text-[12px] text-ink-soft">Phone</dt>
              <dd>{open.phone}</dd>
            </div>
            <div>
              <dt className="text-[12px] text-ink-soft">City</dt>
              <dd>{open.city}</dd>
            </div>
            <div>
              <dt className="text-[12px] text-ink-soft">Orders</dt>
              <dd>{open.orders}</dd>
            </div>
            <div>
              <dt className="text-[12px] text-ink-soft">Lifetime spend</dt>
              <dd className="font-medium">{formatPkr(open.spent)}</dd>
            </div>
          </dl>
          <h3 className="mt-8 font-sans text-[12px] font-medium uppercase tracking-[0.12em] text-ink-soft">Order history</h3>
          {!orders ? (
            <Skeleton rows={3} />
          ) : (
            <ul className="mt-3 divide-y divide-line border-y border-line">
              {orders.map((o) => (
                <li key={o.order_number}>
                  <Link href={`/admin/orders/${o.order_number}`} className="flex items-center justify-between gap-3 py-3 text-[14px] hover:text-plum">
                    <span>
                      {o.order_number}
                      <span className="block text-[12px] text-ink-faint">{formatDate(o.created_at)}</span>
                    </span>
                    <StatusBadge status={o.status} />
                    <span className="tabular-nums">{formatPkr(o.total)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Drawer>
      )}
    </div>
  );
}
