"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const KEY = "wansi_wishlist";

export default function WishlistPage() {
  const [slugs, setSlugs] = useState<string[]>([]);

  useEffect(() => {
    try {
      setSlugs(JSON.parse(localStorage.getItem(KEY) || "[]"));
    } catch {
      setSlugs([]);
    }
  }, []);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl">Wishlist</h1>
      {slugs.length === 0 ? (
        <p className="mt-6 text-[var(--color-secondary)]">
          Saved pieces appear here.{" "}
          <Link href="/collections/ready-to-wear" className="underline">
            Shop New In
          </Link>
        </p>
      ) : (
        <ul className="mt-6 space-y-2">
          {slugs.map((s) => (
            <li key={s}>
              <Link href={`/products/${s}`} className="underline">
                {s}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
