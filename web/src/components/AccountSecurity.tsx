"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { useAuth } from "@/lib/auth";
import { api, setToken } from "@/lib/client";
import { Notice } from "./AccountRecovery";

type Msg = { ok: boolean; text: string } | null;
const errText = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

export function EmailForm() {
  const { user } = useAuth();
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    setBusy(true);
    setMsg(null);
    try {
      const res = await api<{ detail: string }>("/account/email/", {
        method: "POST",
        body: { new_email: String(fd.get("new_email") || "").trim(), password: fd.get("password") },
      });
      form.reset();
      setMsg({ ok: true, text: `${res.detail} Your email stays the same until you open it.` });
    } catch (err) {
      setMsg({ ok: false, text: errText(err, "Couldn't start the change.") });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="grid gap-5 border-t border-line pt-10" aria-labelledby="em-h">
      <div>
        <h2 id="em-h" className="text-[26px]">Change email</h2>
        <p className="mt-1 text-[14px] text-ink-soft">
          Now: <span className="text-ink">{user?.email}</span>. We email a link to the new address to confirm it.
        </p>
      </div>
      <div>
        <label htmlFor="em-new" className="field-label">New email</label>
        <input id="em-new" name="new_email" type="email" required autoComplete="email" className="field" />
      </div>
      <div>
        <label htmlFor="em-pw" className="field-label">Current password</label>
        <input id="em-pw" name="password" type="password" required autoComplete="current-password" className="field" />
      </div>
      <Notice msg={msg} />
      <div>
        <button type="submit" disabled={busy} className="btn btn-primary">{busy ? "Sending" : "Send confirmation link"}</button>
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const next = String(fd.get("new_password") || "");
    if (next !== String(fd.get("confirm") || "")) {
      setMsg({ ok: false, text: "The new passwords do not match." });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const res = await api<{ token: string }>("/auth/password/", {
        method: "POST",
        body: { current_password: fd.get("current_password"), new_password: next },
      });
      setToken(res.token); // other devices are signed out; this one keeps going
      form.reset();
      setMsg({ ok: true, text: "Password changed. Other devices have been signed out." });
    } catch (err) {
      setMsg({ ok: false, text: errText(err, "Couldn't change password") });
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={onSubmit} className="grid gap-5 border-t border-line pt-10" aria-labelledby="pw-h">
      <h2 id="pw-h" className="text-[26px]">Change password</h2>
      <div>
        <label htmlFor="pw-cur" className="field-label">Current password</label>
        <input id="pw-cur" name="current_password" type="password" autoComplete="current-password" required className="field" />
      </div>
      <div>
        <label htmlFor="pw-new" className="field-label">New password</label>
        <input id="pw-new" name="new_password" type="password" autoComplete="new-password" minLength={8} required className="field" aria-describedby="pw-hint" />
        <p id="pw-hint" className="mt-1 text-[12px] text-ink-soft">At least 8 characters. Avoid common passwords.</p>
      </div>
      <div>
        <label htmlFor="pw-conf" className="field-label">Confirm new password</label>
        <input id="pw-conf" name="confirm" type="password" autoComplete="new-password" required className="field" />
      </div>
      <Notice msg={msg} />
      <div>
        <button type="submit" disabled={busy} className="btn btn-primary">{busy ? "Changing" : "Change password"}</button>
      </div>
    </form>
  );
}

export function DeleteAccount() {
  const router = useRouter();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);

  if (user?.is_staff) {
    return (
      <section className="border-t border-line pt-10">
        <h2 className="text-[26px]">Delete account</h2>
        <p className="mt-2 text-[14px] text-ink-soft">Staff accounts are removed by another admin, not from this page.</p>
      </section>
    );
  }

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get("password") || "");
    setBusy(true);
    setMsg(null);
    try {
      await api("/account/delete/", { method: "POST", body: { password } });
      setToken(null);
      window.dispatchEvent(new Event("wansi:logout"));
      router.push("/account/deleted");
    } catch (err) {
      setMsg({ ok: false, text: errText(err, "Couldn't delete the account.") });
      setBusy(false);
    }
  };

  return (
    <section className="border-t border-line pt-10" aria-labelledby="del-h">
      <h2 id="del-h" className="text-[26px]">Delete account</h2>
      <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">
        This removes your sign-in, saved addresses, wishlist and newsletter signup. Past orders stay in our records so we can
        honour exchanges and meet tax rules, but they are no longer linked to you. It cannot be undone.
      </p>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="btn btn-outline mt-5">
          Delete my account
        </button>
      ) : (
        <form onSubmit={onSubmit} className="mt-5 grid gap-5 border border-danger/40 bg-danger-tint/40 p-5">
          <div>
            <label htmlFor="del-pw" className="field-label">Enter your password to confirm</label>
            <input id="del-pw" name="password" type="password" required autoComplete="current-password" className="field bg-white" />
          </div>
          <Notice msg={msg} />
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex min-h-12 cursor-pointer items-center justify-center bg-danger px-6 text-[12px] font-medium uppercase tracking-[0.18em] text-white transition hover:bg-[#8a2823] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? "Deleting" : "Delete permanently"}
            </button>
            <button type="button" onClick={() => { setOpen(false); setMsg(null); }} className="btn btn-outline">
              Keep my account
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
