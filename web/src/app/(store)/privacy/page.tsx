import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";
import { CARE_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What Wansi collects when you shop, why, and who sees it.",
  alternates: { canonical: "/privacy" },
};

// TODO(owner): have this text reviewed before launch, or replace it in Admin > Pages (slug "privacy").
export default function PrivacyPage() {
  return (
    <PolicyPage
      slug="privacy"
      title="Privacy policy"
      updated="13 December 2026"
      sections={[
        {
          heading: "What we collect",
          paragraphs: [
            "When you place an order we collect your name, mobile number, delivery address, city, order notes and, if you give it, your email. If you create an account we also keep your saved addresses, wishlist and order history.",
            "Your browser keeps a cookie that remembers your bag, and a sign-in token if you have an account.",
          ],
        },
        {
          heading: "How we use it",
          paragraphs: [
            "To pack and deliver your order, to call, message or email you about it, to answer questions you send us, and to spot duplicate or fraudulent orders.",
          ],
        },
        {
          heading: "Who sees it",
          paragraphs: [
            "Courier partners receive your name, phone number and address so they can deliver your parcel. The companies that host and run this store process your data on our behalf. We do not sell your personal information.",
          ],
        },
        {
          heading: "Newsletter",
          paragraphs: [
            `If you join the list we use your email only to tell you about new arrivals. To be removed, email ${CARE_EMAIL} and we will delete it.`,
          ],
        },
        {
          heading: "Your choices",
          paragraphs: [
            `You can ask to see, correct or delete the information we hold about you by emailing ${CARE_EMAIL} from the address on your account or order.`,
          ],
        },
      ]}
    />
  );
}
