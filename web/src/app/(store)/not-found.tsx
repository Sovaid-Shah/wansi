import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-32 text-center">
      <p className="eyebrow text-gold-text">404</p>
      <h1 className="mt-4 text-[48px]">This page has moved on</h1>
      <p className="mt-3 text-ink-soft">The piece or page you were looking for isn’t here any more.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/shop" className="btn btn-primary">
          Shop new in
        </Link>
        <Link href="/" className="btn btn-outline">
          Home
        </Link>
      </div>
    </div>
  );
}
