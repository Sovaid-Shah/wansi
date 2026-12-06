"use client";

import { useMemo, useState, useTransition } from "react";
import { addToCart } from "@/lib/cart";
import type { Variant } from "@/lib/api";
import { formatPkr } from "@/lib/api";

export function AddToCart({ variants }: { variants: Variant[] }) {
  const colors = useMemo(
    () => Array.from(new Set(variants.map((v) => v.color).filter(Boolean))),
    [variants]
  );
  const [color, setColor] = useState(colors[0] || "");
  const sizes = useMemo(
    () => variants.filter((v) => v.color === color || !color).map((v) => v.size),
    [variants, color]
  );
  const [size, setSize] = useState(sizes[0] || "");
  const selected = variants.find((v) => v.color === color && v.size === size) || variants[0];
  const [pending, start] = useTransition();
  const [message, setMessage] = useState("");

  const soldOut = !selected || selected.stock <= 0;

  return (
    <div className="space-y-4">
      <p className="text-xl font-medium">{formatPkr(selected?.price)}</p>
      {colors.length > 0 && (
        <div>
          <p className="mb-2 text-xs uppercase tracking-wider text-[var(--color-muted-foreground)]">
            Colour
          </p>
          <div className="flex flex-wrap gap-2">
            {colors.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={`cursor-pointer border px-3 py-2 text-sm transition ${
                  c === color
                    ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white"
                    : "border-[var(--color-border)]"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      )}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs uppercase tracking-wider text-[var(--color-muted-foreground)]">
            Size
          </p>
          <a href="/size-guide" className="text-xs underline">
            Size guide
          </a>
        </div>
        <div className="flex flex-wrap gap-2">
          {sizes.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSize(s)}
              className={`min-h-11 min-w-11 cursor-pointer border px-3 py-2 text-sm ${
                s === size
                  ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white"
                  : "border-[var(--color-border)]"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
      <button
        type="button"
        disabled={soldOut || pending || !selected}
        onClick={() =>
          start(async () => {
            try {
              await addToCart(selected.id, 1);
              setMessage("Added to cart");
            } catch (e) {
              setMessage(e instanceof Error ? e.message : "Could not add");
            }
          })
        }
        className="w-full cursor-pointer bg-[var(--color-accent)] px-4 py-3 text-sm font-medium text-[var(--color-on-accent)] transition enabled:hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {soldOut ? "Sold out" : pending ? "Adding…" : "Add to cart"}
      </button>
      <p className="text-sm text-[var(--color-secondary)]">Cash on delivery available at checkout.</p>
      {message && <p className="text-sm" role="status">{message}</p>}
    </div>
  );
}
