"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

type Seen = { slug: string; title: string; image: string | null };

const KEY = "wansi_recent";
const MAX = 12;

/**
 * Remembers the pieces you opened in this browser and shows the others.
 * Stores only slug, title and image. Prices are not saved, so nothing shown here can be out of date.
 */
export function RecentlyViewed({ current }: { current: Seen }) {
  const [others, setOthers] = useState<Seen[]>([]);
  const { slug, title, image } = current;

  useEffect(() => {
    let list: Seen[] = [];
    try {
      list = JSON.parse(localStorage.getItem(KEY) || "[]");
    } catch {
      list = [];
    }
    const rest = list.filter((p) => p.slug !== slug);
    setOthers(rest.slice(0, 6));
    try {
      localStorage.setItem(KEY, JSON.stringify([{ slug, title, image }, ...rest].slice(0, MAX)));
    } catch {
      /* storage unavailable */
    }
  }, [slug, title, image]);

  if (others.length === 0) return null;
  return (
    <section className="mt-24" aria-labelledby="recent-h">
      <h2 id="recent-h" className="text-[28px] md:text-[34px]">
        Recently viewed
      </h2>
      <ul className="no-scrollbar -mx-4 mt-8 flex gap-4 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-6 md:overflow-visible md:px-0">
        {others.map((p) => (
          <li key={p.slug} className="w-32 shrink-0 md:w-auto">
            <Link href={`/products/${p.slug}`} prefetch={false} className="group block">
              <span className="relative block aspect-[3/4] overflow-hidden bg-sand">
                {p.image && (
                  <Image src={p.image} alt="" fill sizes="(max-width:768px) 128px, 16vw" className="object-cover transition duration-700 group-hover:scale-105" />
                )}
              </span>
              <span className="product-name mt-2 line-clamp-2 block text-ink">{p.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
