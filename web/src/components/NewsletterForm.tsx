"use client";

import { useId, useState } from "react";
import { api } from "@/lib/client";
import { Icon } from "./Icon";

type State = { kind: "idle" } | { kind: "pending" } | { kind: "done" } | { kind: "error"; message: string };

export function NewsletterForm() {
  const id = useId();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState({ kind: "pending" });
    try {
      await api("/newsletter/", { method: "POST", body: { email }, auth: false });
      setState({ kind: "done" });
      setEmail("");
    } catch (err) {
      setState({ kind: "error", message: err instanceof Error ? err.message : "Could not sign you up. Try again." });
    }
  };

  if (state.kind === "done") {
    return (
      <p role="status" className="flex items-center gap-3 text-[15px] text-white">
        <Icon name="check-circle" size={20} className="text-gold" />
        You are on the list. We will email you when new pieces land.
      </p>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor={id} className="sr-only">
        Email address
      </label>
      <div className="flex">
        <input
          id={id}
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Your email address"
          aria-invalid={state.kind === "error"}
          aria-describedby={state.kind === "error" ? `${id}-error` : undefined}
          className="min-h-12 min-w-0 flex-1 border border-white/50 bg-transparent px-4 text-[15px] text-white placeholder:text-white/70 focus:border-white focus:outline-none focus:ring-1 focus:ring-white"
        />
        <button type="submit" disabled={state.kind === "pending"} className="btn btn-light shrink-0">
          {state.kind === "pending" ? "Joining" : "Join"}
        </button>
      </div>
      {state.kind === "error" && (
        <p id={`${id}-error`} role="alert" className="mt-2 text-[13px] text-[#ffb4ae]">
          {state.message}
        </p>
      )}
    </form>
  );
}
