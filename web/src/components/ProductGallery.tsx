"use client";

import Image from "next/image";
import { useRef, useState } from "react";

type Img = { id: number; image: string; alt: string };

export function ProductGallery({ images, title }: { images: Img[]; title: string }) {
  const [active, setActive] = useState(0);
  const railRef = useRef<HTMLDivElement>(null);

  if (images.length === 0) {
    return <div className="aspect-[3/4] bg-sand" aria-label="No image yet" />;
  }

  const goTo = (i: number) => {
    setActive(i);
    const rail = railRef.current;
    if (rail) rail.scrollTo({ left: rail.clientWidth * i, behavior: "smooth" });
  };

  return (
    <div className="lg:grid lg:grid-cols-[76px_1fr] lg:gap-4">
      {images.length > 1 && (
        <ul className="hidden flex-col gap-3 lg:flex" aria-label="Product images">
          {images.map((img, i) => (
            <li key={img.id}>
              <button
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Show image ${i + 1}`}
                aria-current={i === active}
                className={`relative block aspect-[3/4] w-full cursor-pointer overflow-hidden bg-sand transition ${
                  i === active ? "ring-1 ring-ink ring-offset-2" : "opacity-70 hover:opacity-100"
                }`}
              >
                <Image src={img.image} alt="" fill sizes="76px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="relative">
        <div
          ref={railRef}
          className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto"
          onScroll={(e) => {
            const el = e.currentTarget;
            const i = Math.round(el.scrollLeft / el.clientWidth);
            if (i !== active) setActive(i);
          }}
        >
          {images.map((img, i) => (
            <div key={img.id} className="relative aspect-[3/4] w-full shrink-0 snap-center bg-sand">
              <Image
                src={img.image}
                alt={img.alt || `${title} — image ${i + 1}`}
                fill
                priority={i === 0}
                sizes="(max-width:1024px) 100vw, 55vw"
                className="object-cover"
              />
            </div>
          ))}
        </div>
        {images.length > 1 && (
          <div className="absolute inset-x-0 bottom-4 flex justify-center gap-2 lg:hidden">
            {images.map((img, i) => (
              <button
                key={img.id}
                type="button"
                aria-label={`Show image ${i + 1}`}
                onClick={() => goTo(i)}
                className="flex h-6 w-6 cursor-pointer items-center justify-center"
              >
                <span className={`block h-1.5 rounded-full transition-all ${i === active ? "w-5 bg-ink" : "w-1.5 bg-ink/35"}`} />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
