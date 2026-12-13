import { ContentPage } from "./ContentPage";
import { getPage } from "@/lib/api";

export type PolicySection = { heading: string; paragraphs: string[] };

/**
 * Policy pages read from the CMS first (Admin > Pages), so the owner can replace the copy
 * without a deploy. The built-in sections are the fallback until a CMS page exists.
 */
export async function PolicyPage({
  slug,
  title,
  updated,
  sections,
}: {
  slug: string;
  title: string;
  updated: string;
  sections: PolicySection[];
}) {
  const page = await getPage(slug).catch(() => null);
  if (page?.body) {
    return <ContentPage eyebrow="Policies" title={page.title || title} body={page.body} aside={false} />;
  }
  return (
    <ContentPage eyebrow="Policies" title={title} aside={false}>
      <p className="mt-6 text-[13px] text-ink-faint">Last updated {updated}</p>
      <div className="mt-10 space-y-10">
        {sections.map((s) => (
          <section key={s.heading}>
            <h2 className="text-[28px]">{s.heading}</h2>
            <div className="mt-3 space-y-3 text-[16px] leading-[1.8] text-ink-soft">
              {s.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </section>
        ))}
      </div>
    </ContentPage>
  );
}
