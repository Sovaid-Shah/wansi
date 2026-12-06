"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { staff } from "@/lib/staff";
import { Icon, type IconName } from "../Icon";
import { Logo } from "../Logo";
import { ToastProvider } from "./ui";

const NAV: { href: string; label: string; icon: IconName; badge?: "fulfil" }[] = [
  { href: "/admin", label: "Dashboard", icon: "dashboard" },
  { href: "/admin/orders", label: "Orders", icon: "receipt", badge: "fulfil" },
  { href: "/admin/products", label: "Products", icon: "shirt" },
  { href: "/admin/collections", label: "Collections", icon: "layers" },
  { href: "/admin/inventory", label: "Inventory", icon: "warehouse" },
  { href: "/admin/customers", label: "Customers", icon: "users" },
  { href: "/admin/discounts", label: "Discounts", icon: "tag" },
  { href: "/admin/shipping", label: "Delivery zones", icon: "truck" },
  { href: "/admin/content", label: "Storefront content", icon: "megaphone" },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, ready, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [fulfil, setFulfil] = useState(0);
  const isLogin = pathname === "/admin/login";

  useEffect(() => {
    if (!isLogin && ready && (!user || !user.is_staff)) router.replace(`/admin/login?next=${encodeURIComponent(pathname)}`);
  }, [isLogin, ready, user, router, pathname]);

  useEffect(() => {
    setOpen(false);
    if (user?.is_staff) {
      staff
        .get<{ to_fulfil: number }>("/dashboard/")
        .then((d) => setFulfil(d.to_fulfil))
        .catch(() => undefined);
    }
  }, [pathname, user]);

  if (isLogin) return <ToastProvider>{children}</ToastProvider>;

  if (!ready || !user?.is_staff) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-ivory" aria-busy="true">
        <Logo height={34} />
      </div>
    );
  }

  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-3 border-b border-white/10 px-5">
        <Logo tone="ivory" height={26} />
        <span className="rounded-sm border border-white/25 px-1.5 py-0.5 text-[10px] uppercase tracking-[0.18em] text-white/70">Admin</span>
      </div>
      <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-0.5">
          {NAV.map((n) => (
            <li key={n.href}>
              <Link
                href={n.href}
                aria-current={isActive(n.href) ? "page" : undefined}
                className={`flex min-h-10 items-center gap-3 px-3 text-[14px] transition ${
                  isActive(n.href) ? "bg-white/12 text-white" : "text-white/70 hover:bg-white/6 hover:text-white"
                }`}
              >
                <Icon name={n.icon} size={18} />
                <span className="flex-1">{n.label}</span>
                {n.badge === "fulfil" && fulfil > 0 && (
                  <span className="rounded-full bg-gold px-2 py-0.5 text-[11px] font-medium text-plum-deep">{fulfil}</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="border-t border-white/10 p-3">
        <Link href="/" target="_blank" className="flex min-h-10 items-center gap-3 px-3 text-[14px] text-white/70 hover:text-white">
          <Icon name="store" size={18} /> View store
        </Link>
        <a href="http://127.0.0.1:8000/admin/" target="_blank" rel="noreferrer" className="flex min-h-10 items-center gap-3 px-3 text-[14px] text-white/70 hover:text-white">
          <Icon name="file" size={18} /> Raw data (Django)
        </a>
        <button
          type="button"
          onClick={async () => {
            await logout();
            router.replace("/admin/login");
          }}
          className="flex min-h-10 w-full cursor-pointer items-center gap-3 px-3 text-left text-[14px] text-white/70 hover:text-white"
        >
          <Icon name="logout" size={18} /> Sign out
        </button>
        <p className="mt-2 truncate px-3 text-[12px] text-white/45">{user.email || user.name}</p>
      </div>
    </div>
  );

  return (
    <ToastProvider>
      <div className="min-h-dvh bg-[#f7f4ef] lg:grid lg:grid-cols-[248px_1fr]">
        <aside className="no-print sticky top-0 hidden h-dvh bg-plum-deep lg:block">{sidebar}</aside>
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
            <button type="button" aria-label="Close menu" className="absolute inset-0 bg-ink/40" onClick={() => setOpen(false)} />
            <aside className="animate-slide-left absolute inset-y-0 left-0 w-64 bg-plum-deep">{sidebar}</aside>
          </div>
        )}
        <div className="min-w-0">
          <header className="no-print sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-paper/95 px-4 backdrop-blur lg:hidden">
            <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="flex h-10 w-10 cursor-pointer items-center justify-center">
              <Icon name="menu" size={22} />
            </button>
            <Logo height={22} />
          </header>
          <main className="mx-auto max-w-[1280px] px-4 py-8 md:px-8">{children}</main>
        </div>
      </div>
    </ToastProvider>
  );
}
