"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { Card, Field, PageHeader, Skeleton, StatusBadge, btn, input, useToast, useConfirm } from "@/components/admin/ui";
import { Icon } from "@/components/Icon";
import { Logo } from "@/components/Logo";
import { formatDate, formatPkr, ORDER_STATUSES, STATUS_LABEL } from "@/lib/format";
import { NEXT_STATUS, staff, type StaffOrder } from "@/lib/staff";

const COURIERS = ["TCS", "Leopards", "M&P", "PostEx", "Trax", "BlueEx", "Rider (in-house)"];

export default function OrderDetailPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const toast = useToast();
  const confirm = useConfirm();
  const [order, setOrder] = useState<StaffOrder | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    staff.get<StaffOrder>(`/orders/${orderNumber}/`).then(setOrder).catch((e) => setError(e.message));
  }, [orderNumber]);

  const move = async (to: string) => {
    if ((to === "cancelled" || to === "returned") && !(await confirm({ title: `Mark this order as ${STATUS_LABEL[to].toLowerCase()}?`, body: "Stock goes back to inventory.", confirmLabel: `Mark ${STATUS_LABEL[to].toLowerCase()}` }))) return;
    setBusy(true);
    try {
      const o = await staff.post<StaffOrder>(`/orders/${orderNumber}/status/`, { status: to, note });
      setOrder(o);
      setNote("");
      toast(`Order marked ${STATUS_LABEL[to].toLowerCase()}`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Update failed", "error");
    } finally {
      setBusy(false);
    }
  };

  const saveShipping = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    try {
      const o = await staff.patch<StaffOrder>(`/orders/${orderNumber}/`, {
        courier: fd.get("courier"),
        tracking_number: fd.get("tracking_number"),
        notes: fd.get("notes"),
      });
      setOrder(o);
      toast("Saved");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Save failed", "error");
    }
  };

  if (error) return <p className="bg-danger-tint p-4 text-danger">{error}</p>;
  if (!order) return <Skeleton rows={8} />;
  const next = NEXT_STATUS[order.status];
  const waPhone = order.customer_phone.replace(/\D/g, "").replace(/^0/, "92");

  return (
    <div>
      <Link href="/admin/orders" className="no-print mb-4 inline-flex items-center gap-1 text-[13px] text-ink-soft hover:text-ink">
        <Icon name="arrow-left" size={14} /> Orders
      </Link>
      <PageHeader
        title={order.order_number}
        subtitle={
          <span className="flex flex-wrap items-center gap-3">
            <StatusBadge status={order.status} /> Placed {formatDate(order.created_at, true)} · {order.payment_method.toUpperCase()}
          </span>
        }
        actions={
          <div className="no-print flex flex-wrap gap-2">
            <button type="button" onClick={() => window.print()} className={btn.outline}>
              <Icon name="print" size={14} /> Packing slip
            </button>
            {next && (
              <button type="button" disabled={busy} onClick={() => move(next.to)} className={btn.primary}>
                {next.label}
              </button>
            )}
          </div>
        }
      />

      {/* Print-only packing slip header */}
      <div className="mb-6 hidden items-center justify-between border-b border-ink pb-4 print:flex">
        <Logo height={30} />
        <p className="text-sm">Packing slip · {order.order_number}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <Card title={`Items (${order.items.reduce((n, i) => n + i.quantity, 0)})`} pad={false}>
            <ul className="divide-y divide-line">
              {order.items.map((i) => (
                <li key={i.id} className="flex items-center gap-4 px-5 py-4">
                  <span className="relative h-16 w-12 shrink-0 bg-sand">
                    {i.image && <Image src={i.image} alt="" fill sizes="48px" className="object-cover" />}
                  </span>
                  <div className="min-w-0 flex-1 text-[14px]">
                    <p className="text-ink">{i.title}</p>
                    <p className="text-[12px] text-ink-faint">
                      {[i.color, i.size].filter(Boolean).join(" / ")} · SKU {i.sku}
                    </p>
                  </div>
                  <p className="text-[13px] tabular-nums text-ink-soft">
                    {formatPkr(i.unit_price)} × {i.quantity}
                  </p>
                  <p className="w-24 text-right text-[14px] font-medium tabular-nums">{formatPkr(i.line_total)}</p>
                </li>
              ))}
            </ul>
            <dl className="space-y-2 border-t border-line px-5 py-4 text-[14px]">
              <div className="flex justify-between">
                <dt className="text-ink-soft">Subtotal</dt>
                <dd className="tabular-nums">{formatPkr(order.subtotal)}</dd>
              </div>
              {Number(order.discount) > 0 && (
                <div className="flex justify-between text-success">
                  <dt>Discount ({order.coupon_code})</dt>
                  <dd className="tabular-nums">−{formatPkr(order.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-ink-soft">Delivery</dt>
                <dd className="tabular-nums">{formatPkr(order.shipping_fee)}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-2 text-[16px] font-medium">
                <dt>{order.payment_method === "cod" ? "Collect on delivery" : "Total"}</dt>
                <dd className="tabular-nums">{formatPkr(order.total)}</dd>
              </div>
            </dl>
          </Card>

          <Card title="Courier & notes" className="no-print">
            <form onSubmit={saveShipping} className="grid gap-4 sm:grid-cols-2">
              <Field label="Courier" htmlFor="courier">
                <input id="courier" name="courier" list="couriers" defaultValue={order.courier} className={input} />
                <datalist id="couriers">
                  {COURIERS.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </Field>
              <Field label="Tracking number" htmlFor="tracking_number">
                <input id="tracking_number" name="tracking_number" defaultValue={order.tracking_number} className={input} />
              </Field>
              <Field label="Internal notes" htmlFor="notes" className="sm:col-span-2" hint="Customer notes from checkout appear here too.">
                <textarea id="notes" name="notes" rows={3} defaultValue={order.notes} className={`${input} min-h-20`} />
              </Field>
              <div className="sm:col-span-2">
                <button type="submit" className={btn.dark}>
                  Save
                </button>
              </div>
            </form>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Customer">
            <p className="font-medium">{order.customer_name}</p>
            <p className="mt-1 text-[14px] text-ink-soft">{order.customer_phone}</p>
            {order.customer_email && <p className="text-[14px] text-ink-soft">{order.customer_email}</p>}
            {order.account_email && <p className="mt-2 text-[12px] text-success">Registered account</p>}
            <div className="no-print mt-4 flex gap-2">
              <a href={`tel:${order.customer_phone}`} className={btn.ghost}>
                <Icon name="phone" size={16} /> Call
              </a>
              <a
                href={`https://wa.me/${waPhone}?text=${encodeURIComponent(`Assalam o Alaikum ${order.customer_name.split(" ")[0]}, this is Wansi about your order ${order.order_number}.`)}`}
                target="_blank"
                rel="noreferrer"
                className={btn.ghost}
              >
                <Icon name="message" size={16} /> WhatsApp
              </a>
            </div>
            <div className="mt-5 border-t border-line pt-4">
              <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-ink-soft">Deliver to</p>
              <p className="mt-2 text-[14px] leading-relaxed">
                {order.address_line}
                {order.area && (
                  <>
                    <br />
                    {order.area}
                  </>
                )}
                <br />
                {order.city}
              </p>
            </div>
          </Card>

          <Card title="Status" className="no-print">
            <label htmlFor="note" className="mb-1.5 block text-[12px] font-medium">Note for this change (optional)</label>
            <input id="note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Confirmed on call" className={input} />
            <div className="mt-3 flex flex-wrap gap-2">
              {ORDER_STATUSES.filter((s) => s !== order.status).map((s) => (
                <button key={s} type="button" disabled={busy} onClick={() => move(s)} className={s === "cancelled" || s === "returned" ? btn.danger : btn.ghost + " border border-line"}>
                  {STATUS_LABEL[s]}
                </button>
              ))}
            </div>
            <ol className="mt-6 space-y-3 border-t border-line pt-5">
              {[...order.events].reverse().map((e, i) => (
                <li key={i} className="flex gap-3 text-[13px]">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-plum" aria-hidden />
                  <div>
                    <p className="font-medium">{STATUS_LABEL[e.status]}</p>
                    {e.note && <p className="text-ink-soft">{e.note}</p>}
                    <p className="text-[12px] text-ink-faint">{formatDate(e.created_at, true)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </div>
  );
}
