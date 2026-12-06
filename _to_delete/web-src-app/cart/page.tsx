"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatPkr } from "@/lib/api";
import { getCart, removeCartItem, type Cart } from "@/lib/cart";

export default function CartPage() {
  const [cart, setCart] = useState<Cart | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getCart()
      .then(setCart)
      .catch((e) => setError(e.message));
  }, []);

  if (!cart) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16" aria-busy="true">
        <h1 className="text-3xl">Cart</h1>
        {error ? (
          <p className="mt-4 text-sm text-[var(--color-secondary)]">{error}</p>
        ) : (
          <div className="mt-6 h-24 animate-pulse bg-[var(--color-muted)]" />
        )}
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="text-3xl">Cart</h1>
        <p className="mt-4">Your cart is empty</p>
        <Link href="/collections/ready-to-wear" className="mt-6 inline-block underline">
          Shop New In
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl">Cart</h1>
      <ul className="mt-8 divide-y divide-[var(--color-border)]">
        {cart.items.map((item) => (
          <li key={item.id} className="flex items-start justify-between gap-4 py-4">
            <div>
              <p className="font-medium">{item.title}</p>
              <p className="text-sm text-[var(--color-secondary)]">
                {item.color} / {item.size} · Qty {item.quantity}
              </p>
              <p className="mt-1 text-sm">{formatPkr(item.line_total)}</p>
            </div>
            <button
              type="button"
              className="cursor-pointer text-sm underline"
              onClick={async () => setCart(await removeCartItem(item.id))}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-8 flex items-center justify-between">
        <p className="text-lg">Subtotal {formatPkr(cart.subtotal)}</p>
        <Link
          href="/checkout"
          className="cursor-pointer bg-[var(--color-accent)] px-6 py-3 text-sm font-medium text-white"
        >
          Checkout
        </Link>
      </div>
    </div>
  );
}
