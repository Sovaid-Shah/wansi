"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useCallback, useEffect, useState } from "react";
import { DeleteAccount, EmailForm, PasswordForm } from "@/components/AccountSecurity";
import { Icon } from "@/components/Icon";
import { useAuth } from "@/lib/auth";
import type { Order } from "@/lib/cart";
import { api, type Paginated } from "@/lib/client";
import { formatDate, formatPkr, STATUS_LABEL } from "@/lib/format";

export default function AccountPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-5xl px-4 py-20" aria-busy="true" />}>
      <Account />
    </Suspense>
  );
}

function Account() {
  const { user, ready } = useAuth();
  if (!ready) return <div className="mx-auto max-w-5xl px-4 py-20" aria-busy="true" />;
  return user ? <Dashboard /> : <AuthForms />;
}

/* ---------------------------------- Sign in / register ---------------------------------- */

function AuthForms() {
  const { login, register } = useAuth();
  const router = useRouter();
  const next = useSearchParams().get("next");
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const get = (k: string) => String(fd.get(k) || "").trim();
    setError("");
    setPending(true);
    try {
      const u =
        mode === "login"
          ? await login(get("email"), String(fd.get("password") || ""))
          : await register({
              first_name: get("first_name"),
              last_name: get("last_name"),
              email: get("email"),
              phone: get("phone"),
              password: String(fd.get("password") || ""),
            });
      if (next) router.push(next);
      else if (u.is_staff) router.push("/admin");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 pb-24 pt-14">
      <div className="text-center">
        <h1 className="text-[42px]">{mode === "login" ? "Welcome back" : "Create an account"}</h1>
        <p className="mt-2 text-ink-soft">
          {mode === "login"
            ? "Sign in to track orders, save addresses and keep your wishlist on every device."
            : "Faster checkout, order history and a wishlist that follows you."}
        </p>
      </div>
      <div role="tablist" className="mt-10 grid grid-cols-2 border-b border-line">
        {(["login", "register"] as const).map((m) => (
          <button
            key={m}
            role="tab"
            type="button"
            aria-selected={mode === m}
            onClick={() => {
              setMode(m);
              setError("");
            }}
            className={`-mb-px min-h-12 cursor-pointer border-b-2 text-[12px] font-medium uppercase tracking-[0.2em] ${
              mode === m ? "border-ink text-ink" : "border-transparent text-ink-faint"
            }`}
          >
            {m === "login" ? "Sign in" : "Register"}
          </button>
        ))}
      </div>
      <form onSubmit={onSubmit} className="mt-8 space-y-5" key={mode}>
        {mode === "register" && (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="first_name" className="field-label">First name</label>
              <input id="first_name" name="first_name" required autoComplete="given-name" className="field" />
            </div>
            <div>
              <label htmlFor="last_name" className="field-label">Last name</label>
              <input id="last_name" name="last_name" autoComplete="family-name" className="field" />
            </div>
          </div>
        )}
        <div>
          <label htmlFor="email" className="field-label">{mode === "login" ? "Email or username" : "Email"}</label>
          <input id="email" name="email" required type={mode === "login" ? "text" : "email"} autoComplete="email" className="field" />
        </div>
        {mode === "register" && (
          <div>
            <label htmlFor="phone" className="field-label">Mobile <span className="normal-case tracking-normal text-ink-faint">(optional)</span></label>
            <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="0300 1234567" className="field" />
          </div>
        )}
        <div>
          <label htmlFor="password" className="field-label">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={mode === "register" ? 8 : undefined}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            className="field"
            aria-describedby={mode === "register" ? "pw-help" : undefined}
          />
          {mode === "register" && (
            <p id="pw-help" className="mt-1.5 text-[12px] text-ink-soft">At least 8 characters.</p>
          )}
          {mode === "login" && (
            <p className="mt-2 text-right text-[13px]">
              <Link href="/forgot-password" className="hit text-plum underline underline-offset-4">Forgot your password?</Link>
            </p>
          )}
        </div>
        {error && (
          <p role="alert" className="bg-danger-tint p-3 text-[13px] text-danger">
            {error}
          </p>
        )}
        <button type="submit" disabled={pending} className="btn btn-primary w-full">
          {pending ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
        </button>
      </form>
      <p className="mt-8 text-center text-[13px] text-ink-soft">
        Just want to check an order?{" "}
        <Link href="/track-order" className="hit text-plum underline underline-offset-4">
          Track it here
        </Link>
      </p>
    </div>
  );
}

/* ---------------------------------- Dashboard ---------------------------------- */

const TABS = [
  { key: "orders", label: "Orders", icon: "package" },
  { key: "addresses", label: "Addresses", icon: "map-pin" },
  { key: "profile", label: "Profile", icon: "user" },
] as const;

function Dashboard() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const sp = useSearchParams();
  const tab = (sp.get("tab") as (typeof TABS)[number]["key"]) || "orders";

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-12 md:px-8">
      <p className="eyebrow text-gold-text">My account</p>
      <h1 className="mt-2 text-[40px] md:text-[48px]">Salaam, {user?.first_name || user?.name}</h1>
      <div className="mt-10 grid gap-10 md:grid-cols-[220px_1fr]">
        <nav aria-label="Account" className="flex gap-1 overflow-x-auto md:flex-col">
          {TABS.map((t) => (
            <Link
              key={t.key}
              href={`/account?tab=${t.key}`}
              aria-current={tab === t.key ? "page" : undefined}
              className={`flex min-h-11 shrink-0 items-center gap-3 px-3 text-[14px] ${
                tab === t.key ? "bg-plum-tint text-plum" : "text-ink-soft hover:bg-sand hover:text-ink"
              }`}
            >
              <Icon name={t.icon} size={18} /> {t.label}
            </Link>
          ))}
          <Link href="/wishlist" className="flex min-h-11 shrink-0 items-center gap-3 px-3 text-[14px] text-ink-soft hover:bg-sand hover:text-ink">
            <Icon name="heart" size={18} /> Wishlist
          </Link>
          {user?.is_staff && (
            <Link href="/admin" className="flex min-h-11 shrink-0 items-center gap-3 px-3 text-[14px] text-ink-soft hover:bg-sand hover:text-ink">
              <Icon name="dashboard" size={18} /> Admin panel
            </Link>
          )}
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push("/");
            }}
            className="flex min-h-11 shrink-0 cursor-pointer items-center gap-3 px-3 text-left text-[14px] text-ink-soft hover:bg-sand hover:text-ink"
          >
            <Icon name="logout" size={18} /> Sign out
          </button>
        </nav>
        <div>
          {tab === "orders" && <MyOrders />}
          {tab === "addresses" && <Addresses />}
          {tab === "profile" && <Profile />}
        </div>
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const tone =
    status === "delivered"
      ? "bg-success-tint text-success"
      : status === "cancelled" || status === "returned"
        ? "bg-danger-tint text-danger"
        : status === "shipped"
          ? "bg-info-tint text-info"
          : "bg-warning-tint text-warning";
  return <span className={`inline-block px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.12em] ${tone}`}>{STATUS_LABEL[status] || status}</span>;
}

function MyOrders() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  useEffect(() => {
    api<Paginated<Order>>("/account/orders/")
      .then((r) => setOrders(r.results))
      .catch(() => setOrders([]));
  }, []);
  if (orders === null) return <div className="h-40 animate-pulse bg-sand" aria-busy="true" />;
  if (orders.length === 0)
    return (
      <div className="border border-line p-10 text-center">
        <p className="font-display text-2xl">No orders yet</p>
        <p className="mt-2 text-ink-soft">Orders placed while signed in, or with your account email, show up here.</p>
        <Link href="/shop" className="btn btn-primary mt-6">
          Start shopping
        </Link>
      </div>
    );
  return (
    <ul className="space-y-4">
      {orders.map((o) => (
        <li key={o.order_number} className="border border-line bg-paper p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-medium">{o.order_number}</p>
              <p className="text-[13px] text-ink-soft">
                {formatDate(o.created_at)} · {o.items.reduce((n, i) => n + i.quantity, 0)} items · {formatPkr(o.total)}
              </p>
            </div>
            <StatusPill status={o.status} />
          </div>
          <p className="mt-3 line-clamp-1 text-[13px] text-ink-soft">{o.items.map((i) => i.title).join(", ")}</p>
          <Link href={`/order/${o.order_number}`} className="eyebrow mt-4 inline-flex items-center gap-2 text-plum">
            View order <Icon name="arrow-right" size={13} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

type Address = { id: number; label: string; line: string; city: string; area: string; is_default: boolean };

function Addresses() {
  const [list, setList] = useState<Address[] | null>(null);
  const [editing, setEditing] = useState<Address | "new" | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    api<Address[]>("/account/addresses/").then(setList).catch(() => setList([]));
  }, []);
  useEffect(load, [load]);

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const body = {
      label: String(fd.get("label") || "Home"),
      line: String(fd.get("line") || ""),
      city: String(fd.get("city") || ""),
      area: String(fd.get("area") || ""),
      is_default: fd.get("is_default") === "on",
    };
    try {
      if (editing === "new") await api("/account/addresses/", { method: "POST", body });
      else if (editing) await api(`/account/addresses/${editing.id}/`, { method: "PATCH", body });
      setEditing(null);
      setError("");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save");
    }
  };

  if (list === null) return <div className="h-40 animate-pulse bg-sand" aria-busy="true" />;
  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2">
        {list.map((a) => (
          <div key={a.id} className="border border-line bg-paper p-5 text-[14px]">
            <div className="flex items-center justify-between">
              <p className="eyebrow text-ink">{a.label}</p>
              {a.is_default && <span className="text-[11px] uppercase tracking-[0.12em] text-gold-text">Default</span>}
            </div>
            <p className="mt-2 text-ink-soft">
              {a.line}
              {a.area && `, ${a.area}`}
              <br />
              {a.city}
            </p>
            <div className="mt-4 flex gap-4 text-[13px]">
              <button type="button" onClick={() => setEditing(a)} className="min-h-9 cursor-pointer underline underline-offset-4">
                Edit
              </button>
              <button
                type="button"
                onClick={async () => {
                  await api(`/account/addresses/${a.id}/`, { method: "DELETE" });
                  load();
                }}
                className="min-h-9 cursor-pointer text-danger underline underline-offset-4"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() => setEditing("new")}
          className="flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2 border border-dashed border-line-strong text-[13px] text-ink-soft hover:border-ink hover:text-ink"
        >
          <Icon name="plus" size={20} /> Add an address
        </button>
      </div>
      {editing && (
        <form onSubmit={save} className="animate-fade-up mt-8 grid gap-4 border border-line bg-paper p-6 sm:grid-cols-2" key={editing === "new" ? "new" : editing.id}>
          <p className="font-display text-2xl sm:col-span-2">{editing === "new" ? "New address" : "Edit address"}</p>
          <div>
            <label htmlFor="a-label" className="field-label">Label</label>
            <input id="a-label" name="label" defaultValue={editing === "new" ? "Home" : editing.label} className="field" />
          </div>
          <div>
            <label htmlFor="a-city" className="field-label">City</label>
            <input id="a-city" name="city" required defaultValue={editing === "new" ? "" : editing.city} className="field" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="a-line" className="field-label">Address</label>
            <input id="a-line" name="line" required defaultValue={editing === "new" ? "" : editing.line} className="field" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="a-area" className="field-label">Area / landmark</label>
            <input id="a-area" name="area" defaultValue={editing === "new" ? "" : editing.area} className="field" />
          </div>
          <label className="flex items-center gap-3 text-[14px] sm:col-span-2">
            <input type="checkbox" name="is_default" defaultChecked={editing !== "new" && editing.is_default} className="h-4 w-4 accent-[var(--plum)]" />
            Use as my default address
          </label>
          {error && <p role="alert" className="text-[13px] text-danger sm:col-span-2">{error}</p>}
          <div className="flex gap-3 sm:col-span-2">
            <button type="submit" className="btn btn-primary">Save address</button>
            <button type="button" onClick={() => setEditing(null)} className="btn btn-outline">Cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}

function Profile() {
  const { user, refresh } = useAuth();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    try {
      await api("/auth/me/", {
        method: "PATCH",
        body: { first_name: fd.get("first_name"), last_name: fd.get("last_name"), phone: fd.get("phone") },
      });
      await refresh();
      setMsg({ ok: true, text: "Saved" });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "Couldn't save" });
    }
  };
  return (
    <div className="max-w-xl space-y-16">
    <form onSubmit={onSubmit} className="grid gap-5 sm:grid-cols-2">
      <div>
        <label htmlFor="p-first" className="field-label">First name</label>
        <input id="p-first" name="first_name" defaultValue={user?.first_name} className="field" />
      </div>
      <div>
        <label htmlFor="p-last" className="field-label">Last name</label>
        <input id="p-last" name="last_name" defaultValue={user?.last_name} className="field" />
      </div>
      <div>
        <label htmlFor="p-email" className="field-label">Email</label>
        <input id="p-email" value={user?.email} disabled className="field bg-sand text-ink-soft" />
      </div>
      <div>
        <label htmlFor="p-phone" className="field-label">Mobile</label>
        <input id="p-phone" name="phone" type="tel" defaultValue={user?.phone} className="field" />
      </div>
      <div className="flex items-center gap-4 sm:col-span-2">
        <button type="submit" className="btn btn-primary">Save changes</button>
        {msg && (
          <p role={msg.ok ? "status" : "alert"} className={`text-[13px] ${msg.ok ? "text-success" : "text-sale"}`}>
            {msg.text}
          </p>
        )}
      </div>
    </form>
    <EmailForm />
    <PasswordForm />
    <DeleteAccount />
    </div>
  );
}
