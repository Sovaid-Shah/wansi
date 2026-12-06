import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ContentPage } from "@/components/ContentPage";
import { getPage } from "@/lib/api";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPage(slug).catch(() => null);
  if (!page) return { title: "Guide" };
  return {
    title: page.seo_title || page.title,
    description: page.seo_description,
    alternates: { canonical: `/guides/${slug}` },
  };
}

export default async function GuidePage({ params }: Props) {
  const { slug } = await params;
  const page = await getPage(slug).catch(() => null);
  if (!page) notFound();
  return (
    <ContentPage eyebrow="Wansi guide" title={page.title} body={page.body}>
      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/collections/ready-to-wear" className="btn btn-primary">
          Shop ready to wear
        </Link>
        <Link href="/collections/unstitched" className="btn btn-outline">
          Shop unstitched
        </Link>
      </div>
    </ContentPage>
  );
}
