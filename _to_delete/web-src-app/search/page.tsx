import { ProductCard } from "@/components/ProductCard";
import { API_URL, type ProductCard as PC } from "@/lib/api";

type Props = { searchParams: Promise<{ q?: string }> };

export default async function SearchPage({ searchParams }: Props) {
  const { q = "" } = await searchParams;
  let results: PC[] = [];
  if (q) {
    const res = await fetch(`${API_URL}/search/?q=${encodeURIComponent(q)}`, {
      next: { revalidate: 30 },
    });
    if (res.ok) {
      const data = await res.json();
      results = data.results || [];
    }
  }
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl">Search</h1>
      <form className="mt-6">
        <input
          name="q"
          defaultValue={q}
          placeholder="Fabric, piece, colour…"
          className="w-full max-w-md border border-[var(--color-border)] px-3 py-3"
        />
      </form>
      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
        {results.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </div>
  );
}
