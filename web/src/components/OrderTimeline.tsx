import type { OrderEvent } from "@/lib/cart";
import { formatDate, STATUS_LABEL } from "@/lib/format";
import { Icon } from "./Icon";

const FLOW = ["placed", "confirmed", "packed", "shipped", "delivered"];
const COPY: Record<string, string> = {
  placed: "We’ve received your order",
  confirmed: "Confirmed by our team",
  packed: "Packed and ready for the courier",
  shipped: "On its way to you",
  delivered: "Delivered — enjoy!",
};

export function OrderTimeline({ status, events }: { status: string; events: OrderEvent[] }) {
  const when = (s: string) => events.filter((e) => e.status === s).at(-1)?.created_at;
  if (status === "cancelled" || status === "returned") {
    return (
      <div className="flex items-start gap-3 bg-danger-tint p-4 text-[14px] text-danger">
        <Icon name="alert" size={18} />
        <div>
          <p className="font-medium">This order was {STATUS_LABEL[status].toLowerCase()}</p>
          {when(status) && <p className="mt-0.5 text-[13px] opacity-80">{formatDate(when(status), true)}</p>}
        </div>
      </div>
    );
  }
  const current = FLOW.indexOf(status);
  return (
    <ol className="relative" aria-label="Order progress">
      {FLOW.map((s, i) => {
        const done = i <= current;
        return (
          <li key={s} className="relative flex gap-4 pb-6 last:pb-0">
            {i < FLOW.length - 1 && (
              <span aria-hidden className={`absolute left-[11px] top-6 h-[calc(100%-12px)] w-px ${i < current ? "bg-plum" : "bg-line-strong"}`} />
            )}
            <span
              className={`relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                done ? "border-plum bg-plum text-white" : "border-line-strong bg-ivory"
              }`}
            >
              {done && <Icon name="check" size={12} strokeWidth={2.5} />}
            </span>
            <div className="-mt-0.5">
              <p className={`text-[14px] ${done ? "font-medium text-ink" : "text-ink-faint"}`}>{STATUS_LABEL[s]}</p>
              <p className="text-[13px] text-ink-soft">
                {done ? COPY[s] : ""}
                {when(s) && <span className="text-ink-faint"> · {formatDate(when(s), true)}</span>}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
