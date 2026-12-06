import Image from "next/image";
import Link from "next/link";
import type { Order } from "@/lib/cart";
import { formatPkr } from "@/lib/format";

export function OrderSummary({ order }: { order: Order }) {
  return (
    <div>
      <ul className="divide-y divide-line">
        {order.items.map((item) => (
          <li key={item.id} className="flex gap-4 py-4">
            <Link href={`/products/${item.product_slug}`} className="relative h-24 w-18 shrink-0 bg-sand">
              {item.image && <Image src={item.image} alt="" fill sizes="72px" className="object-cover" />}
            </Link>
            <div className="flex-1 text-[14px]">
              <p className="text-ink">{item.title}</p>
              <p className="text-[13px] text-ink-soft">
                {[item.color, item.size].filter(Boolean).join(" / ")} · Qty {item.quantity}
              </p>
            </div>
            <p className="text-[14px]">{formatPkr(item.line_total)}</p>
          </li>
        ))}
      </ul>
      <dl className="space-y-2 border-t border-line pt-4 text-[14px]">
        <div className="flex justify-between">
          <dt className="text-ink-soft">Subtotal</dt>
          <dd>{formatPkr(order.subtotal)}</dd>
        </div>
        {Number(order.discount) > 0 && (
          <div className="flex justify-between text-success">
            <dt>Discount {order.coupon_code && `(${order.coupon_code})`}</dt>
            <dd>−{formatPkr(order.discount)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt className="text-ink-soft">Delivery</dt>
          <dd>{Number(order.shipping_fee) === 0 ? "Free" : formatPkr(order.shipping_fee)}</dd>
        </div>
        <div className="flex justify-between border-t border-line pt-3 text-[16px] font-medium">
          <dt>Total {order.payment_method === "cod" ? "(cash on delivery)" : ""}</dt>
          <dd>{formatPkr(order.total)}</dd>
        </div>
      </dl>
    </div>
  );
}
