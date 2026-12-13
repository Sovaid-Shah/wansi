"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";

export type HeroSlide = {
  id: string;
  image: string;
  headline: string;
  support?: string;
  ctaLabel: string;
  ctaHref: string;
};

const INTERVAL_MS = 6500;

/**
 * Full-bleed home hero. Slides cross-fade; autoplay pauses on hover/focus, has an
 * explicit pause button, and is off entirely under prefers-reduced-motion.
 * Slide markers reuse the logo pill (the identity motif).
 */
export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [held, setHeld] = useState(false);
  const many = slides.length > 1;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
  }, []);

  useEffect(() => {
    if (!many || !playing || held) return;
    const id = setInterval(() => setIndex((n) => (n + 1) % slides.length), INTERVAL_MS);
    return () => clearInterval(id);
  }, [many, playing, held, slides.length]);

  const go = (n: number) => setIndex((n + slides.length) % slides.length);

  return (
    <section
      data-dark
      aria-roledescription="carousel"
      aria-label="Featured collections"
      className="relative h-[calc(100svh-2rem)] min-h-[560px] overflow-hidden bg-plum-deep text-white"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <h1 className="sr-only">Wansi, women&apos;s clothing online in Pakistan</h1>

      {slides.map((s, i) => {
        const active = i === index;
        return (
          <div
            key={s.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${slides.length}`}
            aria-hidden={!active}
            className={`absolute inset-0 transition-opacity duration-1000 ${active ? "z-10 opacity-100" : "pointer-events-none opacity-0"}`}
          >
            <Image
              src={s.image}
              alt=""
              fill
              priority={i === 0}
              quality={75}
              sizes="100vw"
              className="object-cover object-top"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-plum-deep/85 via-ink/10 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 px-5 pb-16 md:px-12 md:pb-20">
              <h2 className="max-w-3xl text-[48px] leading-[1.02] md:text-[88px]">{s.headline}</h2>
              {s.support && <p className="mt-4 max-w-md text-[16px] leading-relaxed text-white/85">{s.support}</p>}
              <Link href={s.ctaHref} tabIndex={active ? 0 : -1} className="btn btn-light mt-7">
                {s.ctaLabel}
              </Link>
            </div>
          </div>
        );
      })}

      {many && (
        <>
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label="Previous slide"
            className="absolute left-3 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center text-white/80 transition hover:text-white md:flex"
          >
            <Icon name="chevron-left" size={28} />
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            aria-label="Next slide"
            className="absolute right-3 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center text-white/80 transition hover:text-white md:flex"
          >
            <Icon name="chevron-right" size={28} />
          </button>

          <div className="absolute bottom-5 right-4 z-20 flex items-center gap-1 md:bottom-8 md:right-12">
            <ul className="flex items-center" aria-label="Choose slide">
              {slides.map((s, i) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={`Slide ${i + 1}`}
                    aria-current={i === index}
                    className="flex h-11 w-7 cursor-pointer items-center justify-center"
                  >
                    <span
                      className={`block w-1.5 rounded-full bg-white transition-all duration-500 ${
                        i === index ? "h-7 opacity-100" : "h-3.5 opacity-45"
                      }`}
                    />
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-pressed={!playing}
              aria-label={playing ? "Pause slideshow" : "Play slideshow"}
              className="flex h-11 w-11 cursor-pointer items-center justify-center text-white/80 transition hover:text-white"
            >
              <Icon name={playing ? "pause" : "play"} size={16} />
            </button>
          </div>
        </>
      )}
    </section>
  );
}
