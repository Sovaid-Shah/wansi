import { discountPercent, formatPkr } from "@/lib/format";

export function Price({
  price,
  compare,
  size = "sm",
}: {
  price: string | null;
  compare?: string | null;
  size?: "sm" | "lg";
}) {
  const off = discountPercent(price, compare ?? null);
  const big = size === "lg";
  return (
    <span className={`inline-flex flex-wrap items-baseline gap-x-2 ${big ? "text-xl" : "text-[13px]"}`}>
      <span className={off ? "font-medium text-sale" : "font-medium text-ink"}>{formatPkr(price)}</span>
      {off > 0 && (
        <>
          <span className={`text-ink-faint line-through ${big ? "text-base" : "text-xs"}`}>
            {formatPkr(compare)}
          </span>
          <span className={`text-sale ${big ? "text-sm" : "text-xs"}`}>−{off}%</span>
        </>
      )}
    </span>
  );
}
