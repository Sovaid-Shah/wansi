import Link from "next/link";

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-[12px] tracking-wide text-ink-soft">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <li>
          <Link href="/" className="hit link-underline hover:text-ink">
            Home
          </Link>
        </li>
        {items.map((item, i) => (
          <li key={`${item.label}-${i}`} className="flex items-center gap-2">
            <span aria-hidden className="text-line-strong">/</span>
            {item.href ? (
              <Link href={item.href} className="hit link-underline capitalize hover:text-ink">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="capitalize text-ink">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
