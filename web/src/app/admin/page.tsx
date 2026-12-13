"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Card, EmptyState, PageHeader, Skeleton, StatusBadge, btn, td, th } from "@/components/admin/ui";
import { Icon } from "@/components/Icon";
import { useAuth } from "@/lib/auth";
import { formatDate, formatPkr, STATUS_LABEL } from "@/lib/format";
import { staff, type Dashboard } from "@/lib/staff";

function Kpi({ label, value, sub, href }: { label: string; value: string; sub?: string; href?: string }) {
  const body = (
    <div className="h-full border border-line bg-paper p-5 transition hover:border-line-strong">
      <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-ink-soft">{label}</p>
      <p className="mt-2 text-[28px] font-medium tabular-nums leading-none text-ink">{value}</p>
      {sub && <p className="mt-2 text-[13px] text-ink-soft">{sub}</p>}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

function RevenueChart({ series }: { series: Dashboard["series"] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...series.map((s) => Number(s.revenue)));
  const W = 720;
  const H = 200;
  const gap = 4;
  const bw = W / series.length - gap;
  const total = series.reduce((n, s) => n + Number(s.revenue), 0);
  const h = hover !== null ? series[hover] : null;
  return (
    <div>
      <div className="mb-4 flex items-baseline justify-between">
        <p className="text-[13px] text-ink-soft">
          {h ? (
            <>
              <span className="font-medium text-ink">{formatDate(h.date)}</span> · {formatPkr(h.revenue)} · {h.orders} orders
            </>
          ) : (
            <>
              <span className="font-medium text-ink">{formatPkr(total)}</span> over 30 days
            </>
          )}
        </p>
      </div>
      <svg viewBox={`0 0 ${W} ${H + 22}`} className="h-auto w-full" role="img" aria-label="Revenue per day, last 30 days">
        {[0.25, 0.5, 0.75, 1].map((t) => (
          <line key={t} x1="0" x2={W} y1={H - H * t} y2={H - H * t} stroke="var(--line)" strokeWidth="1" />
        ))}
        {series.map((s, i) => {
          const v = Number(s.revenue);
          const bh = Math.max(v > 0 ? 3 : 1, (v / max) * (H - 8));
          const x = i * (bw + gap);
          return (
            <g key={s.date} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={x} y={0} width={bw + gap} height={H} fill="transparent" />
              <rect
                x={x}
                y={H - bh}
                width={bw}
                height={bh}
                rx="2"
                fill={hover === i ? "var(--plum-deep)" : v > 0 ? "var(--plum)" : "var(--line-strong)"}
              >
                <title>{`${s.date}: ${formatPkr(s.revenue)} (${s.orders} orders)`}</title>
              </rect>
              {i % 5 === 0 && (
                <text x={x + bw / 2} y={H + 16} textAnchor="middle" fontSize="11" fill="var(--ink-faint)">
                  {new Date(s.date).toLocaleDateString("en-PK", { day: "numeric", month: "short" })}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const [d, setD] = useState<Dashboard | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    staff
      .get<Dashboard>("/dashboard/")
      .then(setD)
      .catch((e) => setError(e.message));
  }, []);

  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div>
      <PageHeader
        title={`${greet}, ${[user?.first_name, user?.name].find((n) => n && !n.includes("@")) || "there"}`}
        subtitle="Here’s how the store is doing."
        actions={
          <>
            <Link href="/admin/products/new" className={btn.outline}>
              <Icon name="plus" size={14} /> Add product
            </Link>
            <Link href="/admin/orders?status=placed" className={btn.primary}>
              Process orders
            </Link>
          </>
        }
      />
      {error && <p className="mb-6 bg-danger-tint p-3 text-danger">{error}</p>}
      {!d ? (
        <Skeleton rows={8} />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <Kpi label="Today" value={formatPkr(d.today.revenue)} sub={`${d.today.orders} orders`} />
            <Kpi label="Last 7 days" value={formatPkr(d.last_7.revenue)} sub={`${d.last_7.orders} orders`} />
            <Kpi label="Last 30 days" value={formatPkr(d.last_30.revenue)} sub={`${d.last_30.orders} orders`} />
            <Kpi label="Avg. order (30d)" value={formatPkr(d.aov_30)} />
            <Kpi label="To fulfil" value={String(d.to_fulfil)} sub="Placed, confirmed or packed" href="/admin/orders?status=placed" />
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
            <Card title="Revenue">
              <RevenueChart series={d.series} />
            </Card>
            <Card title="Orders by status">
              <ul className="space-y-2.5">
                {Object.entries(d.status_counts).map(([s, n]) => {
                  const total = Object.values(d.status_counts).reduce((a, b) => a + b, 0) || 1;
                  return (
                    <li key={s}>
                      <Link href={`/admin/orders?status=${s}`} className="group block">
                        <div className="flex items-center justify-between text-[13px]">
                          <span className="text-ink group-hover:text-plum">{STATUS_LABEL[s]}</span>
                          <span className="tabular-nums text-ink-soft">{n}</span>
                        </div>
                        <div className="mt-1 h-1.5 bg-sand">
                          <div className="h-full bg-plum/70" style={{ width: `${(n / total) * 100}%` }} />
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
            <Card
              title="Recent orders"
              pad={false}
              actions={
                <Link href="/admin/orders" className="text-[13px] text-plum underline-offset-4 hover:underline">
                  View all
                </Link>
              }
            >
              {d.recent_orders.length === 0 ? (
                <EmptyState icon="receipt" title="No orders yet" body="New orders will appear here as they come in." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="border-b border-line">
                      <tr>
                        <th className={th}>Order</th>
                        <th className={th}>Customer</th>
                        <th className={th}>Status</th>
                        <th className={`${th} text-right`}>Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {d.recent_orders.map((o) => (
                        <tr key={o.order_number} className="hover:bg-ivory">
                          <td className={td}>
                            <Link href={`/admin/orders/${o.order_number}`} className="font-medium text-plum hover:underline">
                              {o.order_number}
                            </Link>
                            <p className="text-[12px] text-ink-faint">{formatDate(o.created_at, true)}</p>
                          </td>
                          <td className={td}>
                            {o.customer_name}
                            <p className="text-[12px] text-ink-faint">{o.city}</p>
                          </td>
                          <td className={td}>
                            <StatusBadge status={o.status} />
                          </td>
                          <td className={`${td} text-right tabular-nums`}>{formatPkr(o.total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            <div className="space-y-6">
              <Card
                title="Low stock"
                pad={false}
                actions={
                  <Link href="/admin/inventory?low=1" className="text-[13px] text-plum underline-offset-4 hover:underline">
                    Restock
                  </Link>
                }
              >
                {d.low_stock.length === 0 ? (
                  <p className="p-5 text-[14px] text-ink-soft">Everything is well stocked.</p>
                ) : (
                  <ul className="divide-y divide-line">
                    {d.low_stock.map((v) => (
                      <li key={v.id} className="flex items-center justify-between gap-3 px-5 py-3 text-[14px]">
                        <Link href={`/admin/products/${v.product_id}`} className="min-w-0">
                          <p className="truncate text-ink hover:text-plum">{v.title}</p>
                          <p className="text-[12px] text-ink-faint">
                            {[v.color, v.size].filter(Boolean).join(" / ")} · {v.sku}
                          </p>
                        </Link>
                        <span className={`shrink-0 px-2 py-0.5 text-[12px] font-medium tabular-nums ${v.stock === 0 ? "bg-danger-tint text-danger" : "bg-warning-tint text-warning"}`}>
                          {v.stock === 0 ? "Out" : `${v.stock} left`}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
              <Card title="Best sellers · 30 days" pad={false}>
                {d.top_products.length === 0 ? (
                  <p className="p-5 text-[14px] text-ink-soft">No sales yet this month.</p>
                ) : (
                  <ol className="divide-y divide-line">
                    {d.top_products.map((p, i) => (
                      <li key={p.title} className="flex items-center gap-3 px-5 py-3 text-[14px]">
                        <span className="w-5 font-display text-lg text-gold-text">{i + 1}</span>
                        <span className="min-w-0 flex-1 truncate">{p.title}</span>
                        <span className="text-[12px] tabular-nums text-ink-soft">
                          {p.units} sold · {formatPkr(p.sales)}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </Card>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 text-[13px] text-ink-soft">
            <p>
              <span className="font-medium text-ink">{d.counts.products_live}</span> live products
            </p>
            <p>
              <span className="font-medium text-ink">{d.counts.products_draft}</span> drafts
            </p>
            <p>
              <span className="font-medium text-ink">{d.counts.customers}</span> registered customers
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
