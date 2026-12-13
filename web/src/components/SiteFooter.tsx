import Link from "next/link";
import { CARE_EMAIL, CARE_MAILTO, SITE_HOST, WHATSAPP_DISPLAY } from "@/lib/site";
import { Icon } from "./Icon";
import { Logo } from "./Logo";
import { NewsletterForm } from "./NewsletterForm";

const COLS = [
  {
    title: "Shop",
    links: [
      { href: "/shop", label: "New in" },
      { href: "/collections/ready-to-wear", label: "Ready to wear" },
      { href: "/collections/unstitched", label: "Unstitched" },
      { href: "/collections/accessories", label: "Accessories" },
      { href: "/collections/sale", label: "Sale" },
    ],
  },
  {
    title: "Customer care",
    links: [
      { href: "/track-order", label: "Track your order" },
      { href: "/shipping", label: "Delivery and cash on delivery" },
      { href: "/returns", label: "Exchanges and returns" },
      { href: "/size-guide", label: "Size guide" },
      { href: "/faq", label: "Questions and answers" },
      { href: "/contact", label: "Contact us" },
    ],
  },
  {
    title: "Wansi",
    links: [
      { href: "/about", label: "Our story" },
      { href: "/guides/unstitched-vs-pret", label: "Unstitched or ready to wear?" },
      { href: "/account", label: "My account" },
      { href: "/wishlist", label: "Wishlist" },
      { href: "/privacy", label: "Privacy policy" },
      { href: "/terms", label: "Terms of service" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="bg-plum-deep text-white/85">
      <div className="border-b border-white/10">
        <div className="mx-auto grid max-w-7xl items-center gap-6 px-4 py-12 md:grid-cols-2 md:gap-16 md:px-8">
          <div>
            <h2 className="text-[30px] leading-tight text-white md:text-[38px]">First word on new arrivals</h2>
            <p className="mt-2 text-[14px] text-white/70">One email when a new edit lands. Nothing else.</p>
          </div>
          <NewsletterForm />
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 md:grid-cols-[1.3fr_1fr_1fr_1fr] md:px-8">
        <div>
          <Logo tone="ivory" height={40} />
          <p className="mt-5 max-w-xs text-[14px] leading-relaxed text-white/70">
            Clothes for the women of Pakistan. Honest fabric, considered cuts, and cash on delivery to your door.
          </p>
          <ul className="mt-6 space-y-2 text-[14px]">
            <li className="flex items-center gap-3">
              <Icon name="message" size={17} className="text-gold" /> WhatsApp: {WHATSAPP_DISPLAY}
            </li>
            <li className="flex items-center gap-3">
              <Icon name="mail" size={17} className="text-gold" />
              <a href={CARE_MAILTO} className="hover:text-white">
                {CARE_EMAIL}
              </a>
            </li>
            <li className="text-white/60">
              <a href={`https://${SITE_HOST}`} className="hover:text-white">
                {SITE_HOST}
              </a>
            </li>
          </ul>
        </div>
        {COLS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <p className="eyebrow mb-5 text-gold">{col.title}</p>
            <ul className="space-y-3 text-[14px]">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="link-underline text-white/80 hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 text-[12px] text-white/70 md:flex-row md:px-8">
          <p>
            © {new Date().getFullYear()} Wansi. {SITE_HOST}. All rights reserved.
          </p>
          <p className="flex items-center gap-2">
            <Icon name="cash" size={16} /> Cash on delivery. Prices in PKR, taxes included.
          </p>
        </div>
      </div>
    </footer>
  );
}
