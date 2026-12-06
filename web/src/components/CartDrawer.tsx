"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { FREE_SHIPPING_OVER, formatPkr } from "@/lib/format";
import { useShop } from "@/lib/shop";
import { Icon } from "./Icon";
import { QtyStepper } from "./QtyStepper";

export function FreeShippingBar({ subtotal }: { subtotal: number }) {
  const left = Math.max(0, FREE_SHIPPING_OVER - subtotal);
  const pct = Math.min(100, (subtotal / FREE_SHIPPING_OVER) * 100);
  return (
    <div>
      <p className="text-[13px] text-ink-soft">
        {left > 0 ? (
          <>
            You’re <span className="font-medium text-ink">{formatPkr(left)}</span> away from free delivery
          </>
        ) : (
          <span className="text-success">Your order ships free</span>
        )}
      </p>
      <div className="mt-2 h-[3px] w-full bg-sand-deep" aria-hidden>
        <div className="h-full bg-plum transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function CartDrawer() {
  const { cart, cartOpen, setCartOpen, setQty, remove } = useShop();
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!cartOpen) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setCartOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [cartOpen, setCartOpen]);

  if (!cartOpen) return null;
  const items = cart?.items ?? [];
  const subtotal = Number(cart?.subtotal ?? 0);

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

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Shopping bag">
      <button type="button" aria-label="Close bag" className="animate-fade absolute inset-0 bg-ink/40" onClick={() => setCartOpen(false)} />
      <aside className="animate-slide-right absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-ivory">
        <div className="flex h-16 items-center justify-between border-b border-line px-5">
          <h2 className="font-display text-2xl">Your bag {items.length > 0 && <span className="text-ink-faint">({cart?.count})</span>}</h2>
          <button type="button" onClick={() => setCartOpen(false)} aria-label="Close bag" className="flex h-11 w-11 cursor-pointer items-center justify-center">
            <Icon name="x" size={22} />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
            <Icon name="bag" size={40} strokeWidth={1} className="text-ink-faint" />
            <p className="font-display text-2xl">Your bag is empty</p>
            <p className="text-sm text-ink-soft">Pieces you add will wait here while you browse.</p>
            <Link href="/shop" onClick={() => setCartOpen(false)} className="btn btn-primary mt-2">
              Shop new in
            </Link>
          </div>
        ) : (
          <>
            <div className="border-b border-line px-5 py-4">
              <FreeShippingBar subtotal={subtotal} />
            </div>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
              {items.map((item) => (
                <li key={item.id} className={`flex gap-4 py-5 ${busy === item.id ? "opacity-60" : ""}`}>
                  <Link href={`/products/${item.product_slug}`} onClick={() => setCartOpen(false)} className="relative h-28 w-21 shrink-0 overflow-hidden bg-sand">
                    {item.image && <Image src={item.image} alt={item.title} fill sizes="84px" className="object-cover" />}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex justify-between gap-3">
                      <Link href={`/products/${item.product_slug}`} onClick={() => setCartOpen(false)} className="text-[14px] leading-snug text-ink">
                        {item.title}
                      </Link>
                      <p className="shrink-0 text-[14px] font-medium">{formatPkr(item.line_total)}</p>
                    </div>
                    <p className="mt-1 text-[12px] text-ink-soft">
                      {[item.color, item.size].filter(Boolean).join(" / ")}
                    </p>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <QtyStepper
                        value={item.quantity}
                        max={item.stock}
                        disabled={busy === item.id}
                        onChange={(q) => run(item.id, () => setQty(item.id, q))}
                        label={item.title}
                      />
                      <button
                        type="button"
                        onClick={() => run(item.id, () => remove(item.id))}
                        className="min-h-11 cursor-pointer text-[12px] uppercase tracking-[0.15em] text-ink-soft underline-offset-4 hover:text-ink hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t border-line bg-paper px-5 py-5">
              {error && (
                <p role="alert" className="mb-3 text-sm text-danger">
                  {error}
                </p>
              )}
              <div className="flex items-baseline justify-between">
                <span className="eyebrow text-ink-soft">Subtotal</span>
                <span className="text-lg font-medium">{formatPkr(cart?.subtotal)}</span>
              </div>
              <p className="mt-1 text-[12px] text-ink-soft">Delivery and discounts are worked out at checkout.</p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <Link href="/cart" onClick={() => setCartOpen(false)} className="btn btn-outline">
                  View bag
                </Link>
                <Link href="/checkout" onClick={() => setCartOpen(false)} className="btn btn-primary">
                  Checkout
                </Link>
              </div>
              <p className="mt-3 flex items-center justify-center gap-2 text-[12px] text-ink-soft">
                <Icon name="cash" size={16} /> Pay cash when your parcel arrives
              </p>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
