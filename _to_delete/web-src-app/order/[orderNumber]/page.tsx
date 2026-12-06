"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { formatPkr } from "@/lib/api";

const API_URL = typeof window === "undefined" ? "http://127.0.0.1:8000/api/v1" : "/api/v1";

type Order = {
  order_number: string;
  total: string;
  status: string;
  payment_method: string;
  city: string;
};

export default function OrderPage() {
  const params = useParams<{ orderNumber: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${API_URL}/orders/${params.orderNumber}/`)
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data?.error?.message || "Not found");
        setOrder(data);
      })
      .catch((e) => setError(e.message));
  }, [params.orderNumber]);

  if (error) return <p className="mx-auto max-w-xl px-4 py-16">{error}</p>;
  if (!order) {
    return <div className="mx-auto max-w-xl px-4 py-16" aria-busy="true">Loading order…</div>;
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <h1 className="text-3xl">Order confirmed</h1>
      <p className="mt-4 text-lg">{order.order_number}</p>
      <p className="mt-2 text-[var(--color-secondary)]">
        {formatPkr(order.total)} · {order.payment_method.toUpperCase()} · {order.city}
      </p>
      <p className="mt-6 text-sm text-[var(--color-secondary)]">
        We will confirm by phone/WhatsApp if needed. Status: {order.status}.
      </p>
    </div>
  );
}
