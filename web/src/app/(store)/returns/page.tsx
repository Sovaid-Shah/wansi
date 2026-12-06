import type { Metadata } from "next";
import { ContentPage } from "@/components/ContentPage";
import { getPage } from "@/lib/api";

export const metadata: Metadata = { title: "Exchanges & Returns", alternates: { canonical: "/returns" } };

export default async function ReturnsPage() {
  const page = await getPage("returns").catch(() => null);
  return <ContentPage eyebrow="Customer care" title={page?.title || "Exchanges & returns"} body={page?.body || ""} />;
}
