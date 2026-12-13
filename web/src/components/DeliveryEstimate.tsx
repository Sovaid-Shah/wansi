"use client";

import { useId, useState } from "react";
import { quoteShipping } from "@/lib/cart";
import { CITIES, FREE_SHIPPING_OVER, formatPkr } from "@/lib/format";
import { Icon } from "./Icon";

type State = { kind: "idle" } | { kind: "pending" } | { kind: "ok"; city: string; fee: number } | { kind: "error" };

/** Delivery cost and time for a city, using the same shipping quote the checkout uses. */
export function DeliveryEstimate() {
  const id = useId();
  const [state, setState] = useState<State>({ kind: "idle" });

  const check = async (city: string) => {
    if (!city) {
      setState({ kind: "idle" });
      return;
    }
    setState({ kind: "pending" });
    try {
      const q = await quoteShipping(city);
      setState({ kind: "ok", city, fee: Number(q.shipping_fee) });
    } catch {
      setState({ kind: "error" });
    }
  };

  return (
    <div>
      <label htmlFor={id} className="eyebrow flex items-center gap-2 text-ink-soft">
        <Icon name="map-pin" size={15} /> Delivery to your city
      </label>
      <select id={id} defaultValue="" onChange={(e) => check(e.target.value)} className="field mt-2 cursor-pointer">
        <option value="">Choose your city</option>
        {CITIES.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
      <p role="status" className="mt-2 min-h-5 text-[13px] text-ink-soft">
        {state.kind === "pending" && "Checking delivery"}
        {state.kind === "error" && "Could not check delivery just now. You will see it at checkout."}
        {state.kind === "ok" && (
          <>
            {state.fee === 0 ? "Free delivery to " : `${formatPkr(state.fee)} delivery to `}
            {state.city}, in 2 to 5 working days.
            {state.fee > 0 && ` Free over ${formatPkr(FREE_SHIPPING_OVER)}.`}
          </>
        )}
      </p>
    </div>
  );
}
