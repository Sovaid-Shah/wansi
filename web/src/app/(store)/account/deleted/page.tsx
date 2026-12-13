import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Account Deleted", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <div className="mx-auto max-w-md px-4 pb-24 pt-14">
      <h1 className="text-[40px] leading-tight">Your account is deleted</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">
        Your sign-in, saved addresses and wishlist are gone, and we sent a note to your email. You can still shop as a guest.
      </p>
      <Link href="/shop" className="btn btn-primary mt-8 w-full">Browse new arrivals</Link>
    </div>
  );
}
