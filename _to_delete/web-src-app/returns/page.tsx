import { getPage } from "@/lib/api";

export default async function ReturnsPage() {
  const page = await getPage("returns");
  return (
    <article className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-4xl">{page.title}</h1>
      <p className="mt-6 leading-relaxed text-[var(--color-secondary)]">{page.body}</p>
    </article>
  );
}
