import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import Link from "next/link";
import { ContentPage } from "@/components/ContentPage";
import { CARE_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Questions and Answers",
  description: "Cash on delivery, delivery times, sizing, exchanges and tracking at Wansi.",
  alternates: { canonical: "/faq" },
};

const FAQS: { q: string; a: React.ReactNode; text: string }[] = [
  {
    q: "How does cash on delivery work?",
    text: "You place the order online and pay the courier in cash when the parcel arrives. Card, JazzCash and Easypaisa are not available yet.",
    a: "You place the order online and pay the courier in cash when the parcel arrives. Card, JazzCash and Easypaisa are not available yet.",
  },
  {
    q: "How long does delivery take, and what does it cost?",
    text: "Most cities receive orders in 2 to 5 working days. Delivery is free over Rs. 5,000. Below that, the fee for your city is shown at checkout before you confirm.",
    a: (
      <>
        Most cities receive orders in 2 to 5 working days. Delivery is free over Rs. 5,000. Below that, the fee for your
        city is shown at checkout before you confirm. More on the <Link href="/shipping" className="underline underline-offset-4">delivery page</Link>.
      </>
    ),
  },
  {
    q: "How do I choose my size?",
    text: "Ready to wear is stitched in sizes S to L. Measure your bust, waist and hip in inches and compare them with the size guide.",
    a: (
      <>
        Ready to wear is stitched in sizes S to L. Measure your bust, waist and hip in inches and compare them with the{" "}
        <Link href="/size-guide" className="underline underline-offset-4">size guide</Link>. Between two sizes, size up for khaddar and velvet.
      </>
    ),
  },
  {
    q: "What does unstitched mean?",
    text: "Unstitched pieces are fabric sets, with lengths for the shirt, trouser and dupatta, that you take to your own tailor.",
    a: (
      <>
        Unstitched pieces are fabric sets, with lengths for the shirt, trouser and dupatta, that you take to your own tailor.
        Not sure which to pick? Read <Link href="/guides/unstitched-vs-pret" className="underline underline-offset-4">unstitched or ready to wear</Link>.
      </>
    ),
  },
  {
    q: "Can I exchange something?",
    text: "Unworn pieces with tags attached can be exchanged within 7 days of delivery.",
    a: (
      <>
        Unworn pieces with tags attached can be exchanged within 7 days of delivery. See{" "}
        <Link href="/returns" className="underline underline-offset-4">exchanges and returns</Link> for what qualifies.
      </>
    ),
  },
  {
    q: "How do I track my order?",
    text: "Use the order number from your confirmation and the phone number you ordered with on the track order page.",
    a: (
      <>
        Use the order number from your confirmation and the phone number you ordered with on the{" "}
        <Link href="/track-order" className="underline underline-offset-4">track order</Link> page.
      </>
    ),
  },
  {
    q: "Can I change or cancel an order?",
    text: `Email ${CARE_EMAIL} or message us on WhatsApp with your order number. We can only change orders that have not shipped yet.`,
    a: `Email ${CARE_EMAIL} or message us on WhatsApp with your order number. We can only change orders that have not shipped yet.`,
  },
  {
    q: "Do I need an account to order?",
    text: "No. You can check out as a guest with your name, phone number and address. An account saves your addresses and shows your past orders.",
    a: "No. You can check out as a guest with your name, phone number and address. An account saves your addresses and shows your past orders.",
  },
  {
    q: "How do I use a discount code?",
    text: "Type the code into the discount code box at checkout. The discount shows in your order total before you confirm.",
    a: "Type the code into the discount code box at checkout. The discount shows in your order total before you confirm.",
  },
];

export default function FaqPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.text },
    })),
  };
  return (
    <ContentPage eyebrow="Customer care" title="Questions and answers">
      <JsonLd data={jsonLd} />
      <div className="mt-10 border-t border-line">
        {FAQS.map((f, i) => (
          <details key={f.q} open={i === 0} className="group border-b border-line">
            <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-3 font-display text-[22px] leading-snug [&::-webkit-details-marker]:hidden">
              {f.q}
              <span aria-hidden className="text-2xl font-light transition group-open:rotate-45">+</span>
            </summary>
            <p className="max-w-xl pb-6 text-[15px] leading-relaxed text-ink-soft">{f.a}</p>
          </details>
        ))}
      </div>
    </ContentPage>
  );
}
