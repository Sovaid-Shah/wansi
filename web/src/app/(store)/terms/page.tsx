import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";
import { CARE_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The terms that apply when you order from Wansi.",
  alternates: { canonical: "/terms" },
};

// TODO(owner): have this text reviewed before launch, or replace it in Admin > Pages (slug "terms").
export default function TermsPage() {
  return (
    <PolicyPage
      slug="terms"
      title="Terms of service"
      updated="13 December 2026"
      sections={[
        {
          heading: "Orders",
          paragraphs: [
            "An order is confirmed when we confirm it by phone, WhatsApp or email. We may cancel an order if an item is out of stock, the details are incomplete, or we cannot reach you to confirm.",
          ],
        },
        {
          heading: "Prices and payment",
          paragraphs: [
            "Prices are in Pakistani rupees and include taxes. Payment is cash on delivery: you pay the courier when your parcel arrives. The total you see at checkout, including delivery, is the total you pay.",
          ],
        },
        {
          heading: "Delivery",
          paragraphs: [
            "Most cities receive orders in 2 to 5 working days. Delivery is free on orders over Rs. 5,000. Below that, the fee for your city is shown at checkout before you place the order. Delivery times are estimates, not guarantees.",
          ],
        },
        {
          heading: "Exchanges and returns",
          paragraphs: [
            "Unworn pieces with tags attached can be exchanged within 7 days of delivery. The exchanges and returns page lists what qualifies and how to start one.",
          ],
        },
        {
          heading: "Colour and fabric",
          paragraphs: [
            "We photograph each piece as closely as we can, but screens differ, so a colour may look slightly different in person. Embroidery and print placement can vary a little from piece to piece.",
          ],
        },
        {
          heading: "Your account",
          paragraphs: [
            "You are responsible for keeping your sign-in details private. Tell us straight away if you think someone else has used your account.",
          ],
        },
        {
          heading: "Law and contact",
          paragraphs: [
            `These terms are governed by the laws of Pakistan. Questions about them can be sent to ${CARE_EMAIL}.`,
          ],
        },
      ]}
    />
  );
}
