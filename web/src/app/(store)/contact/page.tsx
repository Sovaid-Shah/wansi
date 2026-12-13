import type { Metadata } from "next";
import Link from "next/link";
import { ContentPage } from "@/components/ContentPage";
import { Icon } from "@/components/Icon";
import { CARE_EMAIL, CARE_MAILTO, WHATSAPP_DISPLAY } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Reach Wansi customer care by WhatsApp or email.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <ContentPage eyebrow="Customer care" title="Contact us" aside={false}>
      <p className="mt-8 max-w-xl text-[16px] leading-[1.8] text-ink-soft">
        Ask about a piece, a size or an order. Include your order number if you have one, and we can answer faster.
      </p>
      <div className="mt-10 grid gap-px bg-line sm:grid-cols-2">
        <div className="bg-ivory p-6">
          <Icon name="message" size={24} className="text-plum" />
          <h2 className="mt-4 text-[26px]">WhatsApp</h2>
          <p className="mt-1 text-[16px] text-ink">{WHATSAPP_DISPLAY}</p>
          <p className="mt-2 text-[14px] text-ink-soft">Monday to Saturday, 10am to 8pm (Pakistan).</p>
        </div>
        <div className="bg-ivory p-6">
          <Icon name="mail" size={24} className="text-plum" />
          <h2 className="mt-4 text-[26px]">Email</h2>
          <a href={CARE_MAILTO} className="link-underline mt-1 inline-block text-[16px] text-ink">
            {CARE_EMAIL}
          </a>
        </div>
      </div>
      <p className="mt-10 text-[15px] text-ink-soft">
        Looking for something quick? Try{" "}
        <Link href="/track-order" className="underline underline-offset-4">tracking your order</Link>,{" "}
        <Link href="/faq" className="underline underline-offset-4">the questions and answers</Link> or the{" "}
        <Link href="/size-guide" className="underline underline-offset-4">size guide</Link>.
      </p>
    </ContentPage>
  );
}
