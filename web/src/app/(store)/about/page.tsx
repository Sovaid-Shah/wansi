import type { Metadata } from "next";
import { ContentPage } from "@/components/ContentPage";
import { getPage } from "@/lib/api";

export const metadata: Metadata = { title: "Our Story", alternates: { canonical: "/about" } };

export default async function AboutPage() {
  const page = await getPage("about").catch(() => null);
  return <ContentPage eyebrow="Wansi" title={page?.title || "Our story"} body={page?.body || ""} aside={false} />;
}
