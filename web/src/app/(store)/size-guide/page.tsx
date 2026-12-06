import type { Metadata } from "next";
import { ContentPage } from "@/components/ContentPage";
import { SizeChart } from "@/components/SizeGuide";
import { getPage } from "@/lib/api";

export const metadata: Metadata = {
  title: "Size Guide",
  description: "Women's clothing size guide for Wansi ready to wear and unstitched.",
  alternates: { canonical: "/size-guide" },
};

export default async function SizeGuidePage() {
  const page = await getPage("size-guide").catch(() => null);
  return (
    <ContentPage eyebrow="Fit" title={page?.title || "Size guide"}>
      <p className="mt-8 text-[15px] text-ink-soft">Body measurements in inches. Ready to wear is cut with 2–3″ of ease.</p>
      <div className="mt-6">
        <SizeChart />
      </div>
      {page?.body && <p className="mt-8 whitespace-pre-line text-[15px] leading-[1.8] text-ink-soft">{page.body}</p>}
      <div className="mt-10 grid gap-6 sm:grid-cols-3">
        {[
          ["Bust", "Around the fullest part of the chest, tape level under the arms."],
          ["Waist", "Around the narrowest part of the torso, usually above the navel."],
          ["Hip", "Around the fullest part of the hips, feet together."],
        ].map(([t, d]) => (
          <div key={t} className="border-t border-ink pt-4">
            <p className="eyebrow text-ink">{t}</p>
            <p className="mt-2 text-[14px] text-ink-soft">{d}</p>
          </div>
        ))}
      </div>
    </ContentPage>
  );
}
