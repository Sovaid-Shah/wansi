"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { ProductCard } from "@/components/ProductCard";
import type { ProductCard as PC } from "@/lib/api";
import { api } from "@/lib/client";
import { useShop } from "@/lib/shop";

export default function WishlistPage() {
  const { wishlist } = useShop();
  const [products, setProducts] = useState<PC[] | null>(null);
  const key = wishlist.join(",");

  useEffect(() => {
    if (!key) {
      setProducts([]);
      return;
    }
    api<{ results: PC[] }>(`/products/?slugs=${encodeURIComponent(key)}`, { auth: false })
      .then((r) => {
        const order = key.split(",");
        setProducts([...r.results].sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug)));
      })
      .catch(() => setProducts([]));
  }, [key]);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-14 md:px-8">
      <div className="text-center">
        <h1 className="text-[42px] md:text-[52px]">Wishlist</h1>
        <p className="mt-2 text-ink-soft">{wishlist.length ? `${wishlist.length} saved ${wishlist.length === 1 ? "piece" : "pieces"}` : "Pieces you love, saved for later."}</p>
      </div>
      {products === null ? (
        <div className="mt-12 grid grid-cols-2 gap-6 md:grid-cols-4" aria-busy="true">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] animate-pulse bg-sand" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center py-24 text-center">
          <Icon name="heart" size={40} strokeWidth={1} className="text-ink-faint" />
          <p className="mt-5 font-display text-2xl">Nothing saved yet</p>
          <p className="mt-2 max-w-sm text-ink-soft">Tap the heart on any piece to keep it here. Sign in to see your wishlist on every device.</p>
          <Link href="/shop" className="btn btn-primary mt-8">
            Shop new in
          </Link>
        </div>
      ) : (
        <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">
          {products.map((p) => (
            <li key={p.id}>
              <ProductCard product={p} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
