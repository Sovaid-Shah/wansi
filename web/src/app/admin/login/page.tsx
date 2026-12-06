"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { useAuth } from "@/lib/auth";

export default function AdminLoginPage() {
  return (
    <Suspense>
      <Login />
    </Suspense>
  );
}

function Login() {
  const { user, ready, login, logout } = useAuth();
  const router = useRouter();
  const next = useSearchParams().get("next") || "/admin";
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (ready && user?.is_staff) router.replace(next);
  }, [ready, user, router, next]);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setPending(true);
    setError("");
    try {
      const u = await login(String(fd.get("email")), String(fd.get("password")));
      if (!u.is_staff) {
        await logout();
        setError("This account doesn’t have admin access.");
        setPending(false);
        return;
      }
      router.replace(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed");
      setPending(false);
    }
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-plum-deep p-12 text-white lg:flex">
        <Logo tone="ivory" height={40} />
        <div>
          <p className="eyebrow text-gold">Wansi Admin</p>
          <p className="mt-4 max-w-md font-display text-[44px] leading-[1.1]">Orders, stock and storefront — in one calm place.</p>
        </div>
        <p className="text-[13px] text-white/50">Staff access only. Activity is tied to your account.</p>
        <svg aria-hidden className="absolute -right-24 top-1/2 h-[560px] -translate-y-1/2 opacity-[0.06]" viewBox="0 0 30 104">
          <rect x="5" y="2" width="20.4" height="100" rx="6" fill="#fff" />
        </svg>
      </div>
      <div className="flex items-center justify-center bg-ivory px-6 py-16">
        <form onSubmit={onSubmit} className="w-full max-w-sm">
          <div className="lg:hidden">
            <Logo height={32} />
          </div>
          <h1 className="mt-8 text-[38px] lg:mt-0">Sign in</h1>
          <p className="mt-1 text-[14px] text-ink-soft">Use your staff email or username.</p>
          <div className="mt-8 space-y-5">
            <div>
              <label htmlFor="email" className="field-label">Email or username</label>
              <input id="email" name="email" required autoComplete="username" className="field" />
            </div>
            <div>
              <label htmlFor="password" className="field-label">Password</label>
              <input id="password" name="password" type="password" required autoComplete="current-password" className="field" />
            </div>
            {error && (
              <p role="alert" className="bg-danger-tint p-3 text-[13px] text-danger">
                {error}
              </p>
            )}
            <button type="submit" disabled={pending} className="btn btn-primary w-full">
              {pending ? "Signing in…" : "Sign in"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
