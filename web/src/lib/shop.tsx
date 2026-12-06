"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useAuth } from "./auth";
import { addToCart, getCart, removeCartItem, updateCartItem, type Cart } from "./cart";
import { api } from "./client";

const WISHLIST_KEY = "wansi_wishlist";

type ShopState = {
  cart: Cart | null;
  cartCount: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  refreshCart: () => Promise<void>;
  add: (variantId: number, qty?: number) => Promise<void>;
  setQty: (itemId: number, qty: number) => Promise<void>;
  remove: (itemId: number) => Promise<void>;
  wishlist: string[];
  isWished: (slug: string) => boolean;
  toggleWish: (slug: string) => void;
};

const ShopContext = createContext<ShopState | null>(null);

function readLocal(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(WISHLIST_KEY) || "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function writeLocal(slugs: string[]) {
  try {
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(slugs));
  } catch {
    /* ignore */
  }
}

export function ShopProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [cart, setCart] = useState<Cart | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlist, setWishlist] = useState<string[]>([]);

  const refreshCart = useCallback(async () => {
    try {
      setCart(await getCart());
    } catch {
      /* API offline: header shows 0 */
    }
  }, []);

  useEffect(() => {
    setWishlist(readLocal());
    // Defer cart API so it doesn't contend with first contentful paint / hero images.
    const run = () => {
      void refreshCart();
    };
    const w = window as Window &
      typeof globalThis & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      };
    if (typeof w.requestIdleCallback === "function") {
      const id = w.requestIdleCallback(run, { timeout: 1500 });
      return () => w.cancelIdleCallback?.(id);
    }
    const t = globalThis.setTimeout(run, 400);
    return () => globalThis.clearTimeout(t);
  }, [refreshCart]);

  // Merge the device wishlist into the account once signed in.
  useEffect(() => {
    if (!user) return;
    const local = readLocal();
    api<{ slugs: string[] }>("/account/wishlist/", { method: "POST", body: { slugs: local } })
      .then((res) => {
        setWishlist(res.slugs);
        writeLocal(res.slugs);
      })
      .catch(() => undefined);
  }, [user]);

  const add = useCallback(async (variantId: number, qty = 1) => {
    const next = await addToCart(variantId, qty);
    setCart(next);
    setCartOpen(true);
  }, []);

  const setQty = useCallback(async (itemId: number, qty: number) => {
    setCart(await updateCartItem(itemId, qty));
  }, []);

  const remove = useCallback(async (itemId: number) => {
    setCart(await removeCartItem(itemId));
  }, []);

  const toggleWish = useCallback(
    (slug: string) => {
      setWishlist((prev) => {
        const has = prev.includes(slug);
        const next = has ? prev.filter((s) => s !== slug) : [slug, ...prev];
        writeLocal(next);
        if (user) {
          const req = has
            ? api(`/account/wishlist/?slug=${encodeURIComponent(slug)}`, { method: "DELETE" })
            : api("/account/wishlist/", { method: "POST", body: { slugs: [slug] } });
          req.catch(() => undefined);
        }
        return next;
      });
    },
    [user]
  );

  const value = useMemo<ShopState>(
    () => ({
      cart,
      cartCount: cart?.count ?? cart?.items.reduce((n, i) => n + i.quantity, 0) ?? 0,
      cartOpen,
      setCartOpen,
      refreshCart,
      add,
      setQty,
      remove,
      wishlist,
      isWished: (slug: string) => wishlist.includes(slug),
      toggleWish,
    }),
    [cart, cartOpen, refreshCart, add, setQty, remove, wishlist, toggleWish]
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error("useShop must be used inside ShopProvider");
  return ctx;
}
