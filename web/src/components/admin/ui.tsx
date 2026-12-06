"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { STATUS_LABEL } from "@/lib/format";
import { Icon, type IconName } from "../Icon";

/* Buttons share the storefront .btn base but run denser in the admin. */
export const btn = {
  primary: "btn btn-primary min-h-10 px-4 text-[11px]",
  dark: "btn btn-dark min-h-10 px-4 text-[11px]",
  outline: "btn btn-outline min-h-10 px-4 text-[11px]",
  ghost:
    "inline-flex min-h-10 cursor-pointer items-center gap-2 px-3 text-[13px] text-ink-soft hover:bg-sand hover:text-ink disabled:cursor-not-allowed disabled:opacity-50",
  danger:
    "inline-flex min-h-10 cursor-pointer items-center gap-2 border border-danger/40 px-4 text-[11px] font-medium uppercase tracking-[0.16em] text-danger hover:bg-danger hover:text-white disabled:opacity-50",
};

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[34px] leading-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-[14px] text-ink-soft">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, actions, children, className = "", pad = true }: { title?: string; actions?: React.ReactNode; children: React.ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={`border border-line bg-paper ${className}`}>
      {title && (
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <h2 className="font-sans text-[13px] font-medium uppercase tracking-[0.14em] text-ink">{title}</h2>
          {actions}
        </div>
      )}
      <div className={pad ? "p-5" : ""}>{children}</div>
    </section>
  );
}

const STATUS_TONE: Record<string, string> = {
  placed: "bg-warning-tint text-warning",
  confirmed: "bg-info-tint text-info",
  packed: "bg-plum-tint text-plum",
  shipped: "bg-info-tint text-info",
  delivered: "bg-success-tint text-success",
  cancelled: "bg-danger-tint text-danger",
  returned: "bg-danger-tint text-danger",
  live: "bg-success-tint text-success",
  draft: "bg-sand-deep text-ink-soft",
  hidden: "bg-sand-deep text-ink-soft",
  active: "bg-success-tint text-success",
  inactive: "bg-sand-deep text-ink-soft",
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.1em] ${STATUS_TONE[status] || "bg-sand text-ink-soft"}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {label || STATUS_LABEL[status] || status}
    </span>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  className = "",
}: {
  label: string;
  htmlFor: string;
  hint?: React.ReactNode;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-[12px] font-medium text-ink">
        {label}
      </label>
      {children}
      {error ? <p className="mt-1 text-[12px] text-danger">{error}</p> : hint ? <p className="mt-1 text-[12px] text-ink-faint">{hint}</p> : null}
    </div>
  );
}

export const input = "field min-h-10 py-2 text-[14px]";

export function EmptyState({ icon, title, body, action }: { icon: IconName; title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-sand text-ink-soft">
        <Icon name={icon} size={24} strokeWidth={1.25} />
      </span>
      <p className="mt-4 font-display text-2xl">{title}</p>
      {body && <p className="mt-1 max-w-sm text-[14px] text-ink-soft">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Drawer({ title, onClose, children, footer, wide = false }: { title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="Close" className="animate-fade absolute inset-0 bg-ink/40" onClick={onClose} />
      <div className={`animate-slide-right absolute inset-y-0 right-0 flex w-full flex-col bg-ivory ${wide ? "max-w-2xl" : "max-w-md"}`}>
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-6">
          <h2 className="text-2xl">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-10 w-10 cursor-pointer items-center justify-center hover:bg-sand">
            <Icon name="x" size={20} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
        {footer && <div className="shrink-0 border-t border-line bg-paper px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
}

export function Toggle({ checked, onChange, label, id }: { checked: boolean; onChange: (v: boolean) => void; label: string; id?: string }) {
  return (
    <label htmlFor={id} className="inline-flex min-h-10 cursor-pointer items-center gap-3 text-[14px]">
      <span className="relative inline-flex">
        <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <span className="h-6 w-11 rounded-full bg-line-strong transition peer-checked:bg-plum peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-plum" />
        <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
      </span>
      {label}
    </label>
  );
}

export function Pager({ page, count, pageSize = 24, onPage }: { page: number; count: number; pageSize?: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(count / pageSize));
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-between border-t border-line px-5 py-3 text-[13px] text-ink-soft">
      <span>
        Page {page} of {pages} · {count} total
      </span>
      <div className="flex gap-1">
        <button type="button" className={btn.ghost} disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <Icon name="chevron-left" size={16} /> Prev
        </button>
        <button type="button" className={btn.ghost} disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Next <Icon name="chevron-right" size={16} />
        </button>
      </div>
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  useEffect(() => {
    const id = setTimeout(() => v !== value && onChange(v), 300);
    return () => clearTimeout(id);
  }, [v, value, onChange]);
  return (
    <label className="relative block w-full max-w-sm">
      <span className="sr-only">{placeholder}</span>
      <Icon name="search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
      <input value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} className={`${input} pl-9`} />
    </label>
  );
}

/* ---------------- Toasts ---------------- */
type Toast = { id: number; text: string; tone: "ok" | "error" };
const ToastCtx = createContext<(text: string, tone?: Toast["tone"]) => void>(() => undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((text: string, tone: Toast["tone"] = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-5 right-5 z-[60] flex flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`animate-fade-up flex items-center gap-2 px-4 py-3 text-[14px] text-white shadow-lg ${t.tone === "ok" ? "bg-ink" : "bg-danger"}`}>
            <Icon name={t.tone === "ok" ? "check-circle" : "alert"} size={16} />
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);

export function Skeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2 p-5" aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-10 animate-pulse bg-sand" />
      ))}
    </div>
  );
}

export const th = "px-5 py-3 text-left text-[11px] font-medium uppercase tracking-[0.12em] text-ink-soft";
export const td = "px-5 py-3.5 text-[14px] align-middle";
