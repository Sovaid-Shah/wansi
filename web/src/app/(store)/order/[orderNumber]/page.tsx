"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { OrderSummary } from "@/components/OrderSummary";
import { OrderTimeline } from "@/components/OrderTimeline";
import { getOrder, type Order } from "@/lib/cart";
import { formatDate } from "@/lib/format";

export default function OrderPage() {
  const params = useParams<{ orderNumber: string }>();
  const fresh = useSearchParams().get("new") === "1";
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getOrder(params.orderNumber)
      .then(setOrder)
      .catch((e) => setError(e.message));
  }, [params.orderNumber]);

  if (error) {
    return (
      <div className="mx-auto max-w-xl px-4 py-28 text-center">
        <h1 className="text-[40px]">Order not found</h1>
        <p className="mt-3 text-ink-soft">{error}</p>
        <Link href="/track-order" className="btn btn-primary mt-8">
          Track an order
        </Link>
      </div>
    );
  }
  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20" aria-busy="true">
        <div className="mx-auto h-10 w-64 animate-pulse bg-sand" />
        <div className="mt-8 h-64 animate-pulse bg-sand" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 pb-24 pt-14 md:px-8">
      <div className="text-center">
        {fresh && <Icon name="check-circle" size={44} strokeWidth={1.1} className="mx-auto text-success" />}
        <p className="eyebrow mt-5 text-gold-text">Order {order.order_number}</p>
        <h1 className="mt-3 text-[40px] md:text-[52px]">
          {fresh ? `Thank you, ${order.customer_name.split(" ")[0]}` : "Your order"}
        </h1>
        <p className="mx-auto mt-3 max-w-md text-ink-soft">
          {fresh
            ? "We’ve got your order. Our team will call or WhatsApp you shortly to confirm before it ships."
            : `Placed on ${formatDate(order.created_at, true)}`}
        </p>
      </div>

      <div className="mt-14 grid gap-12 md:grid-cols-[1fr_1.2fr]">
        <div className="space-y-10">
          <section>
            <h2 className="eyebrow mb-5 text-ink-soft">Status</h2>
            <OrderTimeline status={order.status} events={order.events} />
            {order.tracking_number && (
              <p className="mt-5 bg-sand p-4 text-[14px]">
                {order.courier || "Courier"} tracking: <span className="font-medium">{order.tracking_number}</span>
              </p>
            )}
          </section>
          <section>
            <h2 className="eyebrow mb-3 text-ink-soft">Delivering to</h2>
            <p className="text-[14px] leading-relaxed">
              {order.customer_name}
              <br />
              {order.address_line}
              {order.area && `, ${order.area}`}
              <br />
              {order.city}
              <br />
              {order.customer_phone}
            </p>
          </section>
        </div>
        <section className="bg-paper p-6">
          <h2 className="mb-2 text-2xl">Summary</h2>
          <OrderSummary order={order} />
        </section>
      </div>

      <div className="mt-14 flex flex-wrap justify-center gap-3">
        <Link href="/shop" className="btn btn-primary">
          Continue shopping
        </Link>
        <Link href="/account" className="btn btn-outline">
          My account
        </Link>
      </div>
    </div>
  );
}
