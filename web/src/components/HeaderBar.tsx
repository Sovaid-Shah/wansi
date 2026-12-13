"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { useShop } from "@/lib/shop";
import { Icon } from "./Icon";
import { Logo } from "./Logo";
import { SearchOverlay } from "./SearchOverlay";

export type MegaMenu = { fabrics: string[]; pieces: number[]; cover: string | null; title: string };

export const NAV = [
  { label: "New In", href: "/shop" },
  { label: "Ready to Wear", href: "/collections/ready-to-wear", mega: "ready-to-wear" },
  { label: "Unstitched", href: "/collections/unstitched", mega: "unstitched" },
  { label: "Accessories", href: "/collections/accessories" },
  { label: "Sale", href: "/collections/sale", accent: true },
] as const;

const ANNOUNCEMENTS = [
  "Cash on delivery across Pakistan",
  "Free delivery on orders over Rs. 5,000",
  "7-day exchange on unworn pieces",
];

const HELP_LINKS = [
  { href: "/account", label: "My account", icon: "user" },
  { href: "/track-order", label: "Track your order", icon: "truck" },
  { href: "/wishlist", label: "Wishlist", icon: "heart" },
  { href: "/size-guide", label: "Size guide", icon: "ruler" },
  { href: "/faq", label: "Questions and answers", icon: "message" },
  { href: "/contact", label: "Contact us", icon: "mail" },
] as const;

export function HeaderBar({ menus }: { menus: Record<string, MegaMenu> }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const { cartCount, setCartOpen, wishlist } = useShop();
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [openMega, setOpenMega] = useState<string | null>(null);

  // Home sits the header over the full-bleed hero; every other page gets a solid bar.
  const isHome = pathname === "/";
  const overHero = isHome && !scrolled && !openMega;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setDrawerOpen(false);
    setOpenMega(null);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
  }, [drawerOpen]);

  const position = isHome ? (scrolled ? "fixed top-0" : "absolute top-8") : "sticky top-0";
  const tone = overHero ? "text-white" : "text-ink";
  const iconBtn = `relative flex h-11 w-11 cursor-pointer items-center justify-center transition-colors ${
    overHero ? "hover:text-white/70" : "hover:text-plum"
  }`;

  return (
    <>
      <div className="h-8 bg-plum text-white">
        <p className="mx-auto flex h-full max-w-7xl items-center justify-center gap-10 px-4 text-[11px] uppercase tracking-[0.18em]">
          {ANNOUNCEMENTS.map((a, i) => (
            <span key={a} className={i === 0 ? "" : "hidden md:inline"}>
              {a}
            </span>
          ))}
        </p>
      </div>

      <header
        className={`${position} inset-x-0 z-40 transition-colors duration-300 ${tone} ${
          overHero ? "bg-transparent" : "border-b border-line bg-ivory/95 backdrop-blur"
        }`}
        onMouseLeave={() => setOpenMega(null)}
      >
        {overHero && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-ink/75 via-ink/40 to-transparent"
          />
        )}
        <div
          className={`mx-auto grid max-w-[1600px] grid-cols-[1fr_auto_1fr] items-center px-3 transition-[height] duration-300 md:px-8 ${
            scrolled ? "h-16" : "h-[72px]"
          }`}
        >
          <div className="flex items-center">
            <button
              type="button"
              className={`${iconBtn} xl:hidden`}
              aria-label="Open menu"
              onClick={() => setDrawerOpen(true)}
            >
              <Icon name="menu" size={24} />
            </button>
            <nav aria-label="Main" className="hidden xl:block">
              <ul className="flex items-center gap-8">
                {NAV.map((item) => {
                  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                  const mega = "mega" in item ? item.mega : undefined;
                  const accent = "accent" in item && item.accent;
                  return (
                    <li key={item.href} onMouseEnter={() => setOpenMega(mega ?? null)}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        aria-expanded={mega ? openMega === mega : undefined}
                        onFocus={() => setOpenMega(mega ?? null)}
                        className={`link-underline inline-block py-5 text-[12px] font-medium uppercase tracking-[0.16em] ${
                          accent && !overHero ? "text-sale" : ""
                        }`}
                      >
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>

          <Link href="/" aria-label="Wansi home" className="flex min-h-11 items-center justify-center">
            <Logo tone={overHero ? "ivory" : "plum"} height={scrolled ? 30 : 36} priority />
          </Link>

          <div className="flex items-center justify-end">
            <button type="button" onClick={() => setSearchOpen(true)} className={iconBtn} aria-label="Search">
              <Icon name="search" size={21} />
            </button>
            <Link
              href={user?.is_staff ? "/admin" : "/account"}
              className={`${iconBtn} hidden sm:flex`}
              aria-label={user ? `Account: ${user.name}` : "Sign in"}
              title={user?.is_staff ? "Admin panel" : user ? "My account" : "Sign in"}
            >
              <Icon name="user" size={21} />
            </Link>
            <Link href="/wishlist" className={iconBtn} aria-label={`Wishlist, ${wishlist.length} saved`}>
              <Icon name="heart" size={21} />
              {wishlist.length > 0 && <Badge n={wishlist.length} />}
            </Link>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className={iconBtn}
              aria-label={`Shopping bag, ${cartCount} items`}
            >
              <Icon name="bag" size={21} />
              {cartCount > 0 && <Badge n={cartCount} />}
            </button>
          </div>
        </div>

        {openMega && menus[openMega] && (
          <MegaPanel slug={openMega} menu={menus[openMega]} onClose={() => setOpenMega(null)} />
        )}
      </header>

      {searchOpen && <SearchOverlay onClose={() => setSearchOpen(false)} />}
      {drawerOpen && <MobileDrawer onClose={() => setDrawerOpen(false)} menus={menus} signedIn={!!user} />}
    </>
  );
}

function Badge({ n }: { n: number }) {
  return (
    <span className="absolute right-0.5 top-1.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-plum px-1 text-[10px] font-medium leading-none text-white ring-1 ring-white/70">
      {n > 99 ? "99+" : n}
    </span>
  );
}

function MegaPanel({ slug, menu, onClose }: { slug: string; menu: MegaMenu; onClose: () => void }) {
  return (
    <div className="animate-fade absolute inset-x-0 top-full hidden border-b border-line bg-ivory text-ink xl:block">
      <div className="mx-auto grid max-w-7xl grid-cols-[1fr_1fr_1fr_1.2fr] gap-10 px-8 py-10">
        <MegaCol title="Shop by fabric">
          {menu.fabrics.map((f) => (
            <MegaLink key={f} href={`/collections/${slug}?fabric=${f}`} onClick={onClose}>
              {f}
            </MegaLink>
          ))}
        </MegaCol>
        <MegaCol title="Shop by pieces">
          {menu.pieces.map((p) => (
            <MegaLink key={p} href={`/collections/${slug}?piece_count=${p}`} onClick={onClose}>
              {p === 1 ? "Single piece" : `${p} piece`}
            </MegaLink>
          ))}
          <MegaLink href={`/collections/${slug}?in_stock=true`} onClick={onClose}>
            In stock now
          </MegaLink>
        </MegaCol>
        <MegaCol title="Help me choose">
          <MegaLink href="/size-guide" onClick={onClose}>
            Size guide
          </MegaLink>
          <MegaLink href="/guides/unstitched-vs-pret" onClick={onClose}>
            Unstitched or ready to wear?
          </MegaLink>
          <MegaLink href="/shipping" onClick={onClose}>
            Delivery and cash on delivery
          </MegaLink>
        </MegaCol>
        <Link href={`/collections/${slug}`} onClick={onClose} className="group relative block aspect-[4/3] overflow-hidden bg-sand">
          {menu.cover && (
            <Image src={menu.cover} alt="" fill sizes="25vw" className="object-cover transition duration-700 group-hover:scale-105" />
          )}
          <span className="absolute inset-0 bg-gradient-to-t from-ink/60 to-transparent" />
          <span className="absolute bottom-4 left-4 text-white">
            <span className="block font-display text-2xl">{menu.title}</span>
            <span className="eyebrow mt-1 block">Shop the full range</span>
          </span>
        </Link>
      </div>
    </div>
  );
}

function MegaCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="eyebrow mb-4 text-gold-text">{title}</p>
      <ul className="space-y-2.5">{children}</ul>
    </div>
  );
}

function MegaLink({ href, children, onClick }: { href: string; children: React.ReactNode; onClick: () => void }) {
  return (
    <li>
      <Link href={href} onClick={onClick} className="link-underline text-[14px] capitalize text-ink hover:text-plum">
        {children}
      </Link>
    </li>
  );
}

function MobileDrawer({
  onClose,
  menus,
  signedIn,
}: {
  onClose: () => void;
  menus: Record<string, MegaMenu>;
  signedIn: boolean;
}) {
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 xl:hidden" role="dialog" aria-modal="true" aria-label="Menu">
      <button type="button" aria-label="Close menu" className="animate-fade absolute inset-0 bg-ink/50" onClick={onClose} />
      <div className="animate-slide-left absolute inset-y-0 left-0 flex w-[88%] max-w-sm flex-col bg-ivory">
        <div className="flex h-16 items-center justify-between border-b border-line px-4">
          <Logo height={28} />
          <button type="button" onClick={onClose} aria-label="Close menu" className="flex h-11 w-11 cursor-pointer items-center justify-center">
            <Icon name="x" size={22} />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto px-5 py-2" aria-label="Mobile">
          <ul className="divide-y divide-line">
            {NAV.map((item) => {
              const mega = "mega" in item ? item.mega : undefined;
              const menu = mega ? menus[mega] : undefined;
              return (
                <li key={item.href}>
                  <div className="flex items-center justify-between">
                    <Link
                      href={item.href}
                      className={`flex-1 py-4 font-display text-[28px] leading-none ${
                        "accent" in item && item.accent ? "text-sale" : "text-ink"
                      }`}
                    >
                      {item.label}
                    </Link>
                    {menu && (
                      <button
                        type="button"
                        onClick={() => setOpen(open === mega ? null : mega!)}
                        aria-expanded={open === mega}
                        aria-label={`Show ${item.label} categories`}
                        className="flex h-11 w-11 cursor-pointer items-center justify-center"
                      >
                        <Icon name={open === mega ? "minus" : "plus"} size={18} />
                      </button>
                    )}
                  </div>
                  {menu && open === mega && (
                    <ul className="animate-fade grid grid-cols-2 gap-x-4 gap-y-3 pb-5">
                      {menu.fabrics.map((f) => (
                        <li key={f}>
                          <Link href={`/collections/${mega}?fabric=${f}`} className="text-[14px] capitalize text-ink-soft">
                            {f}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
          <ul className="mt-6 space-y-1 border-t border-line pt-5 text-[14px] text-ink-soft">
            {HELP_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="flex min-h-11 items-center gap-3">
                  <Icon name={l.icon} size={18} />
                  {l.href === "/account" && !signedIn ? "Sign in or register" : l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="border-t border-line bg-sand px-5 py-4 text-[13px] text-ink-soft">
          Cash on delivery. Free delivery over Rs. 5,000.
        </div>
      </div>
    </div>
  );
}
