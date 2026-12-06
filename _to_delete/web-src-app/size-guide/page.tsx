import type { Metadata } from "next";
import { getPage } from "@/lib/api";

export const metadata: Metadata = {
  title: "Size Guide",
  description: "Women clothing size guide for Wansi pret and unstitched.",
  alternates: { canonical: "/size-guide" },
};

export default async function SizeGuidePage() {
  const page = await getPage("size-guide");
  return (
    <article className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-4xl">{page.title}</h1>
      <p className="mt-6 whitespace-pre-wrap leading-relaxed text-[var(--color-secondary)]">
        {page.body}
      </p>
    </article>
  );
}
