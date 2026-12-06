import type { Metadata } from "next";
import { ContentPage } from "@/components/ContentPage";
import { getPage } from "@/lib/api";

export const metadata: Metadata = { title: "Delivery & Cash on Delivery", alternates: { canonical: "/shipping" } };

export default async function ShippingPage() {
  const page = await getPage("shipping").catch(() => null);
  return <ContentPage eyebrow="Customer care" title={page?.title || "Delivery & COD"} body={page?.body || "Cash on delivery across Pakistan."} />;
}
