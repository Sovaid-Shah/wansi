import type { Metadata } from "next";
import { getPage } from "@/lib/api";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPage(slug);
  return {
    title: page.seo_title || page.title,
    description: page.seo_description,
    alternates: { canonical: `/guides/${slug}` },
  };
}

export default async function GuidePage({ params }: Props) {
  const { slug } = await params;
  const page = await getPage(slug);
  return (
    <article className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-4xl">{page.title}</h1>
      <p className="mt-2 text-sm text-[var(--color-muted-foreground)]">Wansi guide</p>
      <div className="mt-8 space-y-4 leading-relaxed text-[var(--color-secondary)]">
        <p>
          <strong>Quick answer:</strong> Pret is finished and ready tonight. Unstitched gives your
          tailor the fabric set for a custom fit and longer wear.
        </p>
        <p>{page.body}</p>
        <p>
          Next: browse{" "}
          <a className="underline" href="/collections/ready-to-wear">
            ready to wear
          </a>{" "}
          or{" "}
          <a className="underline" href="/collections/unstitched">
            unstitched
          </a>
          .
        </p>
      </div>
    </article>
  );
}
