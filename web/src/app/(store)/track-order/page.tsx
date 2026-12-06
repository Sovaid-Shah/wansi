"use client";

import { FormEvent, useState } from "react";
import { Icon } from "@/components/Icon";
import { OrderSummary } from "@/components/OrderSummary";
import { OrderTimeline } from "@/components/OrderTimeline";
import { trackOrder, type Order } from "@/lib/cart";
import { formatDate } from "@/lib/format";

export default function TrackOrderPage() {
  const [number, setNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setPending(true);
    try {
      setOrder(await trackOrder(number.trim(), phone.trim()));
    } catch (err) {
      setOrder(null);
      setError(err instanceof Error ? err.message : "Order not found");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 pb-24 pt-14 md:px-8">
      <div className="mx-auto max-w-lg text-center">
        <Icon name="truck" size={36} strokeWidth={1.1} className="mx-auto text-plum" />
        <h1 className="mt-4 text-[42px] md:text-[52px]">Track your order</h1>
        <p className="mt-3 text-ink-soft">Enter the order number from your confirmation and the mobile number you used at checkout.</p>
      </div>
      <form onSubmit={onSubmit} className="mx-auto mt-10 grid max-w-lg gap-5">
        <div>
          <label htmlFor="order_number" className="field-label">Order number</label>
          <input id="order_number" required value={number} onChange={(e) => setNumber(e.target.value.toUpperCase())} placeholder="WN1A2B3C4D5E" className="field uppercase" />
        </div>
        <div>
          <label htmlFor="phone" className="field-label">Mobile number</label>
          <input id="phone" required type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0300 1234567" className="field" />
        </div>
        {error && (
          <p role="alert" className="text-[14px] text-danger">
            {error}
          </p>
        )}
        <button type="submit" disabled={pending} className="btn btn-primary">
          {pending ? "Looking…" : "Track order"}
        </button>
      </form>

      {order && (
        <div className="animate-fade-up mt-16 grid gap-10 border-t border-line pt-12 md:grid-cols-[1fr_1.2fr]">
          <section>
            <p className="eyebrow text-gold-text">Order {order.order_number}</p>
            <p className="mt-1 text-[13px] text-ink-soft">Placed {formatDate(order.created_at, true)}</p>
            <div className="mt-6">
              <OrderTimeline status={order.status} events={order.events} />
            </div>
            {order.tracking_number && (
              <p className="mt-5 bg-sand p-4 text-[14px]">
                {order.courier || "Courier"} tracking: <span className="font-medium">{order.tracking_number}</span>
              </p>
            )}
          </section>
          <section className="bg-paper p-6">
            <OrderSummary order={order} />
          </section>
        </div>
      )}
    </div>
  );
}
