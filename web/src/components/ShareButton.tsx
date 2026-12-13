"use client";

import { useState } from "react";
import { Icon } from "./Icon";

/** Native share sheet where the browser has one, otherwise copies the link. */
export function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        /* dismissed */
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      /* clipboard blocked */
    }
  };

  return (
    <button
      type="button"
      onClick={share}
      className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-[12px] uppercase tracking-[0.16em] text-ink-soft transition hover:text-ink"
    >
      <Icon name="share" size={16} />
      <span role="status">{copied ? "Link copied" : "Share"}</span>
    </button>
  );
}
