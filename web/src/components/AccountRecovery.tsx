"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useAuth } from "@/lib/auth";
import { ApiError, api } from "@/lib/client";

type Msg = { ok: boolean; text: string } | null;

export function Notice({ msg }: { msg: Msg }) {
  if (!msg) return null;
  return (
    <p
      role={msg.ok ? "status" : "alert"}
      className={`p-3 text-[13px] ${msg.ok ? "bg-plum-tint text-plum" : "bg-danger-tint text-danger"}`}
    >
      {msg.text}
    </p>
  );
}

const message = (err: unknown, fallback: string) =>
  err instanceof ApiError && err.status === 429
    ? "Too many attempts. Please wait a while and try again."
    : err instanceof Error
      ? err.message
      : fallback;

function Shell({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-md px-4 pb-24 pt-14">
      <h1 className="text-[40px] leading-tight">{title}</h1>
      {intro && <p className="mt-2 text-ink-soft">{intro}</p>}
      <div className="mt-8 space-y-5">{children}</div>
    </div>
  );
}

export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState("");
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") || "").trim();
    setBusy(true);
    setMsg(null);
    try {
      await api("/auth/password/forgot/", { method: "POST", body: { email }, auth: false });
      setSentTo(email);
    } catch (err) {
      setMsg({ ok: false, text: message(err, "Couldn't send the link. Try again.") });
    } finally {
      setBusy(false);
    }
  };

  if (sentTo) {
    return (
      <Shell title="Check your email">
        <p role="status" className="text-[15px] leading-relaxed text-ink-soft">
          If an account uses <strong className="text-ink">{sentTo}</strong>, a reset link is on its way. It works for one
          hour. Look in your spam folder if it does not arrive in a few minutes.
        </p>
        <button type="button" onClick={() => setSentTo("")} className="btn btn-outline w-full">
          Use a different email
        </button>
        <p className="text-center text-[13px] text-ink-soft">
          <Link href="/account" className="hit text-plum underline underline-offset-4">Back to sign in</Link>
        </p>
      </Shell>
    );
  }

  return (
    <Shell title="Forgot your password?" intro="Enter the email on your account and we will send you a link to choose a new one.">
      <form onSubmit={onSubmit} className="space-y-5">
        <div>
          <label htmlFor="fp-email" className="field-label">Email</label>
          <input id="fp-email" name="email" type="email" required autoComplete="email" className="field" />
        </div>
        <Notice msg={msg} />
        <button type="submit" disabled={busy} className="btn btn-primary w-full">
          {busy ? "Sending" : "Email me a reset link"}
        </button>
      </form>
      <p className="text-center text-[13px] text-ink-soft">
        <Link href="/account" className="hit text-plum underline underline-offset-4">Back to sign in</Link>
      </p>
    </Shell>
  );
}

export function ResetPasswordForm({ uid, token }: { uid?: string; token?: string }) {
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const next = String(fd.get("new_password") || "");
    if (next !== String(fd.get("confirm") || "")) {
      setMsg({ ok: false, text: "The two passwords do not match." });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      await api("/auth/password/reset/", { method: "POST", body: { uid, token, new_password: next }, auth: false });
      setDone(true);
    } catch (err) {
      setMsg({ ok: false, text: message(err, "Couldn't reset the password.") });
    } finally {
      setBusy(false);
    }
  };

  if (!uid || !token) {
    return (
      <Shell title="This link is not complete">
        <p className="text-[15px] text-ink-soft">Open the link from your email again, or ask for a new one.</p>
        <Link href="/forgot-password" className="btn btn-primary w-full">Get a new link</Link>
      </Shell>
    );
  }
  if (done) {
    return (
      <Shell title="Password updated">
        <p role="status" className="text-[15px] text-ink-soft">
          Your password has been changed and every device was signed out. Sign in with the new one.
        </p>
        <Link href="/account" className="btn btn-primary w-full">Sign in</Link>
      </Shell>
    );
  }
  return (
    <Shell title="Choose a new password">
      <form onSubmit={onSubmit} className="space-y-5">
        <div>
          <label htmlFor="rp-new" className="field-label">New password</label>
          <input id="rp-new" name="new_password" type="password" required minLength={8} autoComplete="new-password" className="field" aria-describedby="rp-hint" />
          <p id="rp-hint" className="mt-1.5 text-[12px] text-ink-soft">At least 8 characters. Avoid common passwords.</p>
        </div>
        <div>
          <label htmlFor="rp-conf" className="field-label">Confirm new password</label>
          <input id="rp-conf" name="confirm" type="password" required autoComplete="new-password" className="field" />
        </div>
        <Notice msg={msg} />
        <button type="submit" disabled={busy} className="btn btn-primary w-full">
          {busy ? "Saving" : "Save new password"}
        </button>
      </form>
      {msg && !msg.ok && (
        <p className="text-center text-[13px] text-ink-soft">
          Link not working?{" "}
          <Link href="/forgot-password" className="text-plum underline underline-offset-4">Ask for a new one</Link>
        </p>
      )}
    </Shell>
  );
}

export function ConfirmEmailChange({ token }: { token?: string }) {
  const { refresh } = useAuth();
  const [state, setState] = useState<{ kind: "idle" | "busy" } | { kind: "done"; email: string } | { kind: "error"; text: string }>({ kind: "idle" });

  const confirm = async () => {
    setState({ kind: "busy" });
    try {
      const res = await api<{ email: string }>("/account/email/confirm/", { method: "POST", body: { token }, auth: false });
      await refresh();
      setState({ kind: "done", email: res.email });
    } catch (err) {
      setState({ kind: "error", text: message(err, "Couldn't confirm the change.") });
    }
  };

  if (!token) {
    return (
      <Shell title="This link is not complete">
        <p className="text-[15px] text-ink-soft">Open the link from your email again.</p>
      </Shell>
    );
  }
  if (state.kind === "done") {
    return (
      <Shell title="Email confirmed">
        <p role="status" className="text-[15px] text-ink-soft">
          Your account email is now <strong className="text-ink">{state.email}</strong>. Use it the next time you sign in.
        </p>
        <Link href="/account?tab=profile" className="btn btn-primary w-full">Go to my account</Link>
      </Shell>
    );
  }
  return (
    <Shell title="Confirm your new email" intro="Press the button to switch your account to the address this link was sent to.">
      {state.kind === "error" && <Notice msg={{ ok: false, text: state.text }} />}
      <button type="button" onClick={confirm} disabled={state.kind === "busy"} className="btn btn-primary w-full">
        {state.kind === "busy" ? "Confirming" : "Confirm email change"}
      </button>
      {state.kind === "error" && (
        <p className="text-center text-[13px] text-ink-soft">
          <Link href="/account?tab=profile" className="text-plum underline underline-offset-4">Request the change again</Link>
        </p>
      )}
    </Shell>
  );
}
