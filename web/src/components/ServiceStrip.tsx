import { Icon, type IconName } from "./Icon";

const ITEMS: { icon: IconName; title: string; body: string }[] = [
  { icon: "cash", title: "Cash on delivery", body: "Pay at your door, anywhere in Pakistan" },
  { icon: "truck", title: "Free delivery", body: "On orders over Rs. 5,000. Arrives in 2–5 working days" },
  { icon: "refresh", title: "7-day exchange", body: "Unworn pieces with tags attached" },
  { icon: "message", title: "WhatsApp support", body: "Real people, 10am – 8pm, Mon to Sat" },
];

export function ServiceStrip() {
  return (
    <section aria-label="Shopping with Wansi" className="border-t border-line bg-ivory">
      <ul className="mx-auto grid max-w-7xl grid-cols-2 gap-y-8 px-4 py-10 md:grid-cols-4 md:px-8">
        {ITEMS.map((it) => (
          <li key={it.title} className="flex flex-col items-center px-3 text-center">
            <Icon name={it.icon} size={26} strokeWidth={1.25} className="text-plum" />
            <p className="eyebrow mt-3 text-ink">{it.title}</p>
            <p className="mt-1.5 max-w-[22ch] text-[13px] leading-snug text-ink-soft">{it.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
