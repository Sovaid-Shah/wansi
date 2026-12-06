import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-[var(--color-border)] bg-[var(--color-primary)] text-[var(--color-on-primary)]">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-3">
        <div>
          <p className="font-[family-name:var(--font-display)] text-2xl">Wansi</p>
          <p className="mt-2 text-sm opacity-80">Women clothing. Calm elegance. COD-first Pakistan.</p>
        </div>
        <div className="flex flex-col gap-2 text-sm">
          <Link href="/shipping" className="cursor-pointer hover:underline">
            Shipping & COD
          </Link>
          <Link href="/returns" className="cursor-pointer hover:underline">
            Returns
          </Link>
          <Link href="/size-guide" className="cursor-pointer hover:underline">
            Size guide
          </Link>
          <Link href="/guides/unstitched-vs-pret" className="cursor-pointer hover:underline">
            Unstitched vs pret
          </Link>
        </div>
        <div className="text-sm opacity-80">
          <p>WhatsApp / phone support on order confirmation.</p>
          <p className="mt-2">© {new Date().getFullYear()} Wansi</p>
        </div>
      </div>
    </footer>
  );
}
