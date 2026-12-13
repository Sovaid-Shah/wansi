"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { FreeShippingBar } from "@/components/CartDrawer";
import { Icon } from "@/components/Icon";
import { QtyStepper } from "@/components/QtyStepper";
import { formatPkr } from "@/lib/format";
import { useShop } from "@/lib/shop";

export default function CartPage() {
  const { cart, setQty, remove } = useShop();
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState("");

  const run = async (id: number, fn: () => Promise<void>) => {
    setBusy(id);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't update your bag");
    } finally {
      setBusy(null);
    }
  };

  if (!cart) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16" aria-busy="true">
        <h1 className="text-[42px]">Your bag</h1>
        <div className="mt-8 h-32 animate-pulse bg-sand" />
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-28 text-center">
        <Icon name="bag" size={44} strokeWidth={1} className="text-ink-faint" />
        <h1 className="mt-6 text-[42px]">Your bag is empty</h1>
        <p className="mt-3 text-ink-soft">Save pieces to your bag as you browse. They will wait here.</p>
        <div className="mt-8 flex gap-3">
          <Link href="/shop" className="btn btn-primary">
            Shop new in
          </Link>
          <Link href="/wishlist" className="btn btn-outline">
            View wishlist
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-12 md:px-8">
      <h1 className="text-[42px] md:text-[52px]">Your bag</h1>
      <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_360px]">
        <div>
          <div className="hidden grid-cols-[1fr_140px_120px] border-b border-ink pb-3 text-[11px] uppercase tracking-[0.18em] text-ink-soft md:grid">
            <span>Item</span>
            <span>Quantity</span>
            <span className="text-right">Total</span>
          </div>
          <ul className="divide-y divide-line">
            {cart.items.map((item) => (
              <li key={item.id} className={`grid grid-cols-[84px_1fr] gap-4 py-6 md:grid-cols-[96px_1fr_140px_120px] md:items-center ${busy === item.id ? "opacity-60" : ""}`}>
                <Link href={`/products/${item.product_slug}`} className="relative aspect-[3/4] overflow-hidden bg-sand">
                  {item.image && <Image src={item.image} alt={item.title} fill sizes="96px" className="object-cover" />}
                </Link>
                <div>
                  <Link href={`/products/${item.product_slug}`} className="text-[15px] text-ink hover:text-plum">
                    {item.title}
                  </Link>
                  <p className="mt-1 text-[13px] text-ink-soft">{[item.color, item.size].filter(Boolean).join(" / ")}</p>
                  <p className="mt-1 text-[13px] text-ink-soft">{formatPkr(item.price)}</p>
                  <div className="mt-3 flex items-center gap-4 md:hidden">
                    <QtyStepper value={item.quantity} max={item.stock} label={item.title} disabled={busy === item.id} onChange={(q) => run(item.id, () => setQty(item.id, q))} />
                    <span className="ml-auto font-medium">{formatPkr(item.line_total)}</span>
                  </div>
                  <button type="button" onClick={() => run(item.id, () => remove(item.id))} className="mt-2 min-h-11 cursor-pointer text-[12px] uppercase tracking-[0.15em] text-ink-soft underline-offset-4 hover:text-ink hover:underline">
                    Remove
                  </button>
                </div>
                <div className="hidden md:block">
                  <QtyStepper value={item.quantity} max={item.stock} label={item.title} disabled={busy === item.id} onChange={(q) => run(item.id, () => setQty(item.id, q))} />
                </div>
                <p className="hidden text-right font-medium md:block">{formatPkr(item.line_total)}</p>
              </li>
            ))}
          </ul>
          {error && (
            <p role="alert" className="mt-4 text-sm text-danger">
              {error}
            </p>
          )}
          <Link href="/shop" className="eyebrow mt-6 inline-flex items-center gap-2 text-ink">
            <Icon name="arrow-left" size={14} /> Continue shopping
          </Link>
        </div>

        <aside className="h-fit bg-paper p-6 lg:sticky lg:top-24" aria-label="Order summary">
          <h2 className="text-2xl">Order summary</h2>
          <div className="mt-5">
            <FreeShippingBar subtotal={Number(cart.subtotal)} />
          </div>
          <dl className="mt-6 space-y-3 text-[14px]">
            <div className="flex justify-between">
              <dt className="text-ink-soft">Subtotal ({cart.count} items)</dt>
              <dd>{formatPkr(cart.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-soft">Delivery</dt>
              <dd className="text-ink-soft">At checkout</dd>
            </div>
          </dl>
          <div className="mt-5 flex justify-between border-t border-line pt-5 text-[16px] font-medium">
            <span>Estimated total</span>
            <span>{formatPkr(cart.subtotal)}</span>
          </div>
          <Link href="/checkout" className="btn btn-primary mt-6 w-full">
            Proceed to checkout
          </Link>
          <p className="mt-4 text-center text-[12px] text-ink-soft">Have a discount code? Add it at checkout.</p>
        </aside>
      </div>
    </div>
  );
}
