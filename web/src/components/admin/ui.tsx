"use client";

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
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
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusable = () => Array.from(panel.current?.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])') ?? []).filter((el) => el.offsetParent !== null);
    (panel.current?.querySelector<HTMLElement>("form input, form textarea, form select") ?? focusable()[0])?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('[role="alertdialog"]')) return;
      if (e.key === "Escape") return onClose();
      if (e.key !== "Tab") return;
      const els = focusable();
      if (!els.length) return;
      const first = els[0];
      const last = els[els.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      opener?.focus?.();
    };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" tabIndex={-1} aria-label="Close" className="animate-fade absolute inset-0 bg-ink/40" onClick={onClose} />
      <div ref={panel} className={`animate-slide-right absolute inset-y-0 right-0 flex w-full flex-col bg-ivory shadow-2xl ${wide ? "max-w-2xl" : "max-w-md"}`}>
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
  const id = useId();
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  useEffect(() => {
    const id = setTimeout(() => v !== value && onChange(v), 300);
    return () => clearTimeout(id);
  }, [v, value, onChange]);
  return (
    <div className="relative block w-full max-w-sm">
      <label htmlFor={id} className="sr-only">
        {placeholder}
      </label>
      <Icon name="search" size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint" />
      <input id={id} type="search" value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} className={`${input} pl-10 pr-10 [&::-webkit-search-cancel-button]:hidden`} />
      {v && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            setV("");
            onChange("");
          }}
          className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center text-ink-faint hover:text-ink"
        >
          <Icon name="x" size={16} />
        </button>
      )}
    </div>
  );
}

/* ---------------- Confirm dialog (replaces window.confirm) ---------------- */
type ConfirmOpts = { title: string; body?: string; confirmLabel?: string; danger?: boolean };
const ConfirmCtx = createContext<(o: ConfirmOpts) => Promise<boolean>>(() => Promise.resolve(false));
export const useConfirm = () => useContext(ConfirmCtx);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const ask = useCallback((o: ConfirmOpts) => new Promise<boolean>((resolve) => setState({ ...o, resolve })), []);
  const done = (v: boolean) => {
    state?.resolve(v);
    setState(null);
  };
  useEffect(() => {
    if (!state) return;
    const opener = document.activeElement as HTMLElement | null;
    cancel.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        state.resolve(false);
        setState(null);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      opener?.focus?.();
    };
  }, [state]);
  return (
    <ConfirmCtx.Provider value={ask}>
      {children}
      {state && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby={state.body ? "confirm-body" : undefined}>
          <div className="animate-fade absolute inset-0 bg-ink/50" onClick={() => done(false)} aria-hidden />
          <div className="animate-fade-up relative w-full max-w-md border border-line bg-paper p-6 shadow-2xl">
            <h2 id="confirm-title" className="text-2xl">
              {state.title}
            </h2>
            {state.body && (
              <p id="confirm-body" className="mt-2 text-[14px] text-ink-soft">
                {state.body}
              </p>
            )}
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button ref={cancel} type="button" className={btn.outline} onClick={() => done(false)}>
                Keep it
              </button>
              <button type="button" className={state.danger === false ? btn.primary : "btn min-h-10 bg-danger px-4 text-[11px] text-white hover:opacity-90"} onClick={() => done(true)}>
                {state.confirmLabel || "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmCtx.Provider>
  );
}

/* ---------------- Image picker with preview and drop ---------------- */
const MAX_IMAGE_MB = 8;
export function FileInput({ id, name, current, hint }: { id: string; name: string; current?: string | null; hint?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<{ name: string; size: number } | null>(null);
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  const take = (f: File | undefined) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) return setError("That file is not an image. Use JPG, PNG or WebP.");
    if (f.size > MAX_IMAGE_MB * 1024 * 1024) return setError(`Image is over ${MAX_IMAGE_MB} MB. Compress it and try again.`);
    setError("");
    setFile({ name: f.name, size: f.size });
    setPreview(URL.createObjectURL(f));
    if (ref.current) {
      const dt = new DataTransfer();
      dt.items.add(f);
      ref.current.files = dt.files;
    }
  };
  const shown = preview || current;
  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          take(e.dataTransfer.files[0]);
        }}
        className={`flex items-center gap-4 border border-dashed p-3 ${over ? "border-plum bg-plum-tint" : "border-line-strong bg-paper"}`}
      >
        <span className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden bg-sand text-ink-faint">
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown} alt="Selected image preview" className="h-full w-full object-cover" />
          ) : (
            <Icon name="upload" size={24} strokeWidth={1.25} />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] text-ink">{file ? file.name : current ? "Current image" : "No image yet"}</p>
          <p className="text-[12px] text-ink-faint">{file ? `${file.size < 1024 * 1024 ? `${Math.max(1, Math.round(file.size / 1024))} KB` : `${(file.size / 1024 / 1024).toFixed(1)} MB`}, saves when you press Save` : "Drop an image here or choose one"}</p>
          <button type="button" onClick={() => ref.current?.click()} className={`${btn.outline} mt-2 min-h-9`}>
            {shown ? "Replace image" : "Choose image"}
          </button>
        </div>
        <input ref={ref} id={id} name={name} type="file" accept="image/*" hidden onChange={(e) => take(e.target.files?.[0])} />
      </div>
      {error ? (
        <p role="alert" className="mt-1 text-[12px] text-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1 text-[12px] text-ink-faint">{hint}</p>
      ) : null}
    </div>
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
