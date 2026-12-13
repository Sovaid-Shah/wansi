"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Variant } from "@/lib/api";
import { useShop } from "@/lib/shop";
import { DeliveryEstimate } from "./DeliveryEstimate";
import { Icon } from "./Icon";
import { Price } from "./Price";
import { QtyStepper } from "./QtyStepper";
import { SizeGuideButton } from "./SizeGuide";

export function ProductPurchase({ slug, title, variants }: { slug: string; title: string; variants: Variant[] }) {
  const { add, isWished, toggleWish } = useShop();
  const live = useMemo(() => variants.filter((v) => v.is_active), [variants]);
  const colors = useMemo(() => {
    const seen = new Map<string, string>();
    live.forEach((v) => v.color && !seen.has(v.color) && seen.set(v.color, v.color_hex || "#000"));
    return Array.from(seen, ([name, hex]) => ({ name, hex }));
  }, [live]);

  const firstInStock = live.find((v) => v.stock > 0) || live[0];
  const [color, setColor] = useState(firstInStock?.color || "");
  const forColor = live.filter((v) => !color || v.color === color);
  const [size, setSize] = useState(forColor.find((v) => v.stock > 0)?.size || "");
  const selected = forColor.find((v) => v.size === size) || (forColor.length === 1 ? forColor[0] : undefined);
  const [qty, setQty] = useState(1);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const anyStock = live.some((v) => v.stock > 0);
  const needsSize = forColor.length > 1 && !selected;
  const soldOut = selected ? selected.stock <= 0 : !anyStock;
  const lowStock = selected && selected.stock > 0 && selected.stock <= 3;
  const wished = isWished(slug);

  // The sticky mobile bar only shows once the main button has scrolled out of view.
  const ctaRef = useRef<HTMLDivElement>(null);
  const [ctaVisible, setCtaVisible] = useState(true);
  useEffect(() => {
    const el = ctaRef.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([entry]) => setCtaVisible(entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const onAdd = async () => {
    if (!selected) {
      setMessage({ ok: false, text: "Please choose a size" });
      return;
    }
    setPending(true);
    setMessage(null);
    try {
      await add(selected.id, qty);
      setMessage({ ok: true, text: "Added to your bag" });
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : "Could not add to bag" });
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="space-y-7">
      <div>
        <Price price={selected?.price ?? firstInStock?.price ?? null} compare={selected?.compare_at_price ?? firstInStock?.compare_at_price} size="lg" />
        <p className="mt-1 text-[12px] text-ink-soft">Tax included. Delivery worked out at checkout.</p>
      </div>

      {colors.length > 0 && (
        <fieldset>
          <legend className="eyebrow mb-3 text-ink-soft">
            Colour: <span className="normal-case tracking-normal text-ink">{color}</span>
          </legend>
          <div className="flex flex-wrap gap-3">
            {colors.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => {
                  setColor(c.name);
                  const inColor = live.filter((v) => v.color === c.name);
                  setSize(inColor.find((v) => v.size === size && v.stock > 0)?.size || inColor.find((v) => v.stock > 0)?.size || "");
                  setMessage(null);
                }}
                aria-pressed={c.name === color}
                aria-label={c.name}
                title={c.name}
                className={`h-11 w-11 cursor-pointer rounded-full ring-offset-2 transition ${c.name === color ? "ring-1 ring-ink" : "ring-1 ring-line-strong hover:ring-ink"}`}
                style={{ background: c.hex }}
              />
            ))}
          </div>
        </fieldset>
      )}

      {forColor.some((v) => v.size) && (
        <fieldset id="size-picker">
          <div className="mb-3 flex items-center justify-between">
            <legend className="eyebrow text-ink-soft">
              Size{size && <>: <span className="normal-case tracking-normal text-ink">{size}</span></>}
            </legend>
            <SizeGuideButton />
          </div>
          <div className="flex flex-wrap gap-2">
            {forColor.map((v) => {
              const out = v.stock <= 0;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setSize(v.size);
                    setMessage(null);
                  }}
                  aria-pressed={v.size === size}
                  aria-label={`${v.size}${out ? ", sold out" : ""}`}
                  className={`relative h-12 min-w-14 cursor-pointer border px-4 text-[14px] transition ${
                    v.size === size ? "border-ink bg-ink text-white" : "border-line-strong hover:border-ink"
                  } ${out ? "text-ink-faint" : ""}`}
                >
                  {v.size}
                  {out && (
                    <span aria-hidden className="absolute inset-0 overflow-hidden">
                      <span className="absolute left-1/2 top-1/2 h-px w-[140%] -translate-x-1/2 -translate-y-1/2 -rotate-[20deg] bg-current opacity-60" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {lowStock && <p className="mt-3 text-[13px] text-warning">Only {selected!.stock} left in this size</p>}
        </fieldset>
      )}

      <div ref={ctaRef} className="flex gap-3">
        <QtyStepper value={qty} onChange={setQty} max={Math.max(1, Math.min(10, selected?.stock ?? 1))} label={title} />
        <button
          type="button"
          onClick={onAdd}
          disabled={pending || soldOut}
          className="btn btn-primary h-11 min-h-11 flex-1"
        >
          {soldOut ? "Sold out" : pending ? "Adding…" : needsSize ? "Choose a size" : "Add to bag"}
        </button>
        <button
          type="button"
          onClick={() => toggleWish(slug)}
          aria-pressed={wished}
          aria-label={wished ? "Remove from wishlist" : "Save to wishlist"}
          className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center border border-line-strong hover:border-ink"
        >
          <Icon name="heart" size={19} filled={wished} className={wished ? "text-plum" : ""} />
        </button>
      </div>
      {message && (
        <p role="status" className={`flex items-center gap-2 text-[13px] ${message.ok ? "text-success" : "text-danger"}`}>
          <Icon name={message.ok ? "check-circle" : "alert"} size={16} />
          {message.text}
          {message.ok && (
            <Link href="/checkout" className="ml-auto underline underline-offset-4">
              Checkout
            </Link>
          )}
        </p>
      )}

      <DeliveryEstimate />

      <ul className="space-y-3 border-y border-line py-5 text-[13px] text-ink-soft">
        <li className="flex items-center gap-3">
          <Icon name="cash" size={18} className="text-plum" /> Cash on delivery: pay when it arrives
        </li>
        <li className="flex items-center gap-3">
          <Icon name="truck" size={18} className="text-plum" /> Delivered in 2–5 working days, free over Rs. 5,000
        </li>
        <li className="flex items-center gap-3">
          <Icon name="refresh" size={18} className="text-plum" /> 7-day exchange on unworn pieces with tags
        </li>
      </ul>
      {!ctaVisible && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-4 border-t border-line bg-ivory/95 px-4 py-3 backdrop-blur lg:hidden">
          <div className="min-w-0 flex-1">
            <p className="product-name truncate text-ink">{title}</p>
            <Price price={selected?.price ?? firstInStock?.price ?? null} compare={selected?.compare_at_price ?? firstInStock?.compare_at_price} />
          </div>
          <button
            type="button"
            disabled={pending || soldOut}
            onClick={() => {
              if (needsSize) document.getElementById("size-picker")?.scrollIntoView({ behavior: "smooth", block: "center" });
              else onAdd();
            }}
            className="btn btn-primary shrink-0"
          >
            {soldOut ? "Sold out" : pending ? "Adding" : needsSize ? "Choose a size" : "Add to bag"}
          </button>
        </div>
      )}
    </div>
  );
}
