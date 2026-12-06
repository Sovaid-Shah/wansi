import Image from "next/image";
import Link from "next/link";

const nav = [
  { href: "/collections/ready-to-wear", label: "Ready to Wear" },
  { href: "/collections/unstitched", label: "Unstitched" },
  { href: "/collections/accessories", label: "Accessories" },
  { href: "/collections/sale", label: "Sale" },
];

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-background)]/95 backdrop-blur-sm">
      <div className="bg-[var(--color-primary)] px-4 py-2 text-center text-xs tracking-wide text-[var(--color-on-primary)]">
        Cash on delivery across Pakistan · Free delivery over city threshold
      </div>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
        <Link href="/" className="cursor-pointer" prefetch>
          <Image
            src="/brand/logo-navy.svg"
            alt="Wansi"
            width={160}
            height={46}
            priority
            className="h-10 w-auto"
          />
        </Link>
        <nav className="hidden items-center gap-6 md:flex">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="cursor-pointer text-sm font-medium text-[var(--color-foreground)] transition hover:text-[var(--color-accent)]"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-4 text-sm">
          <Link href="/search" className="cursor-pointer hover:text-[var(--color-accent)]">
            Search
          </Link>
          <Link href="/wishlist" className="cursor-pointer hover:text-[var(--color-accent)]">
            Wishlist
          </Link>
          <Link href="/cart" className="cursor-pointer font-medium hover:text-[var(--color-accent)]">
            Cart
          </Link>
        </div>
      </div>
    </header>
  );
}
