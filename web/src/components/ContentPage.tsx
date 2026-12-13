import Link from "next/link";
import { CARE_EMAIL, CARE_MAILTO, WHATSAPP_DISPLAY } from "@/lib/site";
import { Breadcrumbs } from "./Breadcrumbs";

export function ContentPage({
  eyebrow,
  title,
  body,
  children,
  aside = true,
}: {
  eyebrow?: string;
  title: string;
  body?: string;
  children?: React.ReactNode;
  aside?: boolean;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-8 md:px-8">
      <Breadcrumbs items={[{ label: title }]} />
      <div className={`mt-10 grid gap-14 ${aside ? "lg:grid-cols-[1fr_280px]" : ""}`}>
        <article className="min-w-0 max-w-2xl">
          {eyebrow && <p className="eyebrow text-gold-text">{eyebrow}</p>}
          <h1 className="mt-3 text-[44px] leading-tight md:text-[56px]">{title}</h1>
          <div className="mt-4 h-px w-16 bg-gold" aria-hidden />
          {body && (
            <div className="mt-8 space-y-4 text-[16px] leading-[1.8] text-ink-soft">
              {body
                .split(/\n{2,}/)
                .map((para, i) => (
                  <p key={i} className="whitespace-pre-line">
                    {para}
                  </p>
                ))}
            </div>
          )}
          {children}
        </article>
        {aside && (
          <aside className="h-fit border-t border-ink pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
            <p className="eyebrow text-ink">Need help?</p>
            <ul className="mt-4 space-y-3 text-[14px]">
              {[
                ["/track-order", "Track your order"],
                ["/shipping", "Delivery & cash on delivery"],
                ["/returns", "Exchanges & returns"],
                ["/size-guide", "Size guide"],
              ].map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="link-underline text-ink-soft hover:text-ink">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-[13px] leading-relaxed text-ink-soft">
              WhatsApp {WHATSAPP_DISPLAY}, or email{" "}
              <a href={CARE_MAILTO} className="link-underline text-ink">
                {CARE_EMAIL}
              </a>
              . Monday to Saturday, 10am – 8pm (Pakistan).
            </p>
          </aside>
        )}
      </div>
    </div>
  );
}
