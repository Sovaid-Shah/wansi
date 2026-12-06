"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { ProductCard as ProductCardType } from "@/lib/api";
import { discountPercent } from "@/lib/format";
import { useShop } from "@/lib/shop";
import { Icon } from "./Icon";
import { Price } from "./Price";

export function ProductCard({
  product,
  priority = false,
  sizes = "(max-width:768px) 50vw, (max-width:1200px) 33vw, 25vw",
}: {
  product: ProductCardType;
  priority?: boolean;
  sizes?: string;
}) {
  const { isWished, toggleWish } = useShop();
  const wished = isWished(product.slug);
  const off = discountPercent(product.price, product.compare_at_price);
  // Hover swap image only mounts after first hover — halves PLP image requests.
  const [hoverReady, setHoverReady] = useState(false);

  return (
    <div
      className="group relative"
      onMouseEnter={() => {
        if (product.secondary_image) setHoverReady(true);
      }}
    >
      <Link href={`/products/${product.slug}`} className="block cursor-pointer" prefetch={false}>
        <div className="relative aspect-[3/4] overflow-hidden bg-sand">
          {product.primary_image ? (
            <>
              <Image
                src={product.primary_image}
                alt={product.title}
                fill
                sizes={sizes}
                quality={70}
                priority={priority}
                loading={priority ? "eager" : "lazy"}
                className="object-cover transition duration-700 ease-[var(--ease-soft)] group-hover:scale-[1.03]"
              />
              {hoverReady && product.secondary_image && (
                <Image
                  src={product.secondary_image}
                  alt=""
                  aria-hidden
                  fill
                  sizes={sizes}
                  quality={65}
                  loading="lazy"
                  className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                />
              )}
            </>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-ink-faint">Wansi</div>
          )}
          <div className="absolute left-0 top-3 flex flex-col items-start gap-1">
            {off > 0 && product.in_stock && (
              <span className="bg-sale px-2 py-1 text-[10px] font-medium uppercase tracking-[0.15em] text-white">
                Sale
              </span>
            )}
            {!product.in_stock && (
              <span className="bg-ink px-2 py-1 text-[10px] font-medium uppercase tracking-[0.15em] text-white">
                Sold out
              </span>
            )}
          </div>
          <span className="absolute inset-x-0 bottom-0 hidden translate-y-full bg-white/95 py-3 text-center text-[11px] font-medium uppercase tracking-[0.2em] text-ink transition duration-300 group-hover:translate-y-0 md:block">
            {product.in_stock ? "View piece" : "View details"}
          </span>
        </div>
        <div className="mt-3 space-y-1 px-0.5">
          <p className="text-[11px] uppercase tracking-[0.16em] text-ink-faint">
            {product.fabric}
            {product.piece_count ? ` · ${product.piece_count} pc` : ""}
          </p>
          <h3 className="font-sans text-[14px] font-normal leading-snug text-ink">{product.title}</h3>
          <Price price={product.price} compare={product.compare_at_price} />
          {product.colors.length > 0 && (
            <div className="flex gap-1.5 pt-1" aria-label={`Colours: ${product.colors.map((c) => c.name).join(", ")}`}>
              {product.colors.slice(0, 5).map((c) => (
                <span
                  key={c.name}
                  title={c.name}
                  className="h-3 w-3 rounded-full ring-1 ring-line-strong ring-offset-1"
                  style={{ background: c.hex }}
                />
              ))}
            </div>
          )}
        </div>
      </Link>
      <button
        type="button"
        onClick={() => toggleWish(product.slug)}
        aria-pressed={wished}
        aria-label={wished ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
        className="absolute right-2 top-2 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-ink transition hover:bg-white/80"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/85">
          <Icon name="heart" size={17} filled={wished} className={wished ? "text-plum" : ""} />
        </span>
      </button>
    </div>
  );
}
