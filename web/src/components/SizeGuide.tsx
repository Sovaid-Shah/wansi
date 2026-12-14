"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { Icon } from "./Icon";
import { Portal } from "./Portal";

const CHART = [
  { size: "XS", bust: 32, waist: 26, hip: 34, length: 38 },
  { size: "S", bust: 34, waist: 28, hip: 36, length: 39 },
  { size: "M", bust: 36, waist: 30, hip: 38, length: 40 },
  { size: "L", bust: 38, waist: 32, hip: 40, length: 41 },
  { size: "XL", bust: 41, waist: 35, hip: 43, length: 42 },
];

export function SizeChart() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[300px] text-left text-[14px]">
        <caption className="sr-only">Body measurements in inches</caption>
        <thead>
          <tr className="border-b border-ink text-[11px] uppercase tracking-[0.1em] text-ink-soft sm:tracking-[0.15em]">
            <th scope="col" className="py-3 pr-3 font-medium">Size</th>
            <th scope="col" className="py-3 pr-3 font-medium">Bust</th>
            <th scope="col" className="py-3 pr-3 font-medium">Waist</th>
            <th scope="col" className="py-3 pr-3 font-medium">Hip</th>
            <th scope="col" className="py-3 font-medium">Shirt length</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {CHART.map((r) => (
            <tr key={r.size} className="border-b border-line">
              <th scope="row" className="py-3 pr-3 font-medium">{r.size}</th>
              <td className="py-3 pr-3">{r.bust}″</td>
              <td className="py-3 pr-3">{r.waist}″</td>
              <td className="py-3 pr-3">{r.hip}″</td>
              <td className="py-3">{r.length}″</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SizeGuideButton() {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  useEffect(() => {
    if (!open) return;
    api<{ body: string }>("/pages/size-guide/", { auth: false })
      .then((p) => setNote(p.body))
      .catch(() => undefined);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="flex min-h-11 cursor-pointer items-center gap-1.5 text-[12px] underline underline-offset-4">
        <Icon name="ruler" size={15} /> Size guide
      </button>
      {open && (
        <Portal>
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Size guide">
          <button type="button" aria-label="Close size guide" className="animate-fade absolute inset-0 bg-ink/40" onClick={() => setOpen(false)} />
          <div className="animate-slide-right absolute inset-y-0 right-0 w-full max-w-lg overflow-y-auto bg-ivory p-6 md:p-10">
            <div className="flex items-center justify-between">
              <h2 className="text-3xl">Size guide</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="flex h-11 w-11 cursor-pointer items-center justify-center">
                <Icon name="x" size={22} />
              </button>
            </div>
            <p className="mt-3 text-[14px] text-ink-soft">Body measurements in inches. Ready to wear is cut with 2–3″ of ease.</p>
            <div className="mt-6">
              <SizeChart />
            </div>
            {note && <p className="mt-6 whitespace-pre-line text-[14px] leading-relaxed text-ink-soft">{note}</p>}
          </div>
        </div>
        </Portal>
      )}
    </>
  );
}
