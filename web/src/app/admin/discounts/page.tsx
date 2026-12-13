"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Card, Drawer, EmptyState, Field, PageHeader, Skeleton, StatusBadge, Toggle, btn, input, td, th, useToast, useConfirm } from "@/components/admin/ui";
import { Icon } from "@/components/Icon";
import { formatDate, formatPkr } from "@/lib/format";
import { staff, type Coupon } from "@/lib/staff";

export default function DiscountsPage() {
  const toast = useToast();
  const [list, setList] = useState<Coupon[] | null>(null);
  const [editing, setEditing] = useState<Coupon | "new" | null>(null);
  const load = useCallback(() => staff.get<Coupon[]>("/coupons/").then(setList).catch(() => setList([])), []);
  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <PageHeader
        title="Discount codes"
        subtitle="Codes shoppers enter at checkout. Percentage or fixed amount, with optional minimum spend and limits."
        actions={
          <button type="button" onClick={() => setEditing("new")} className={btn.primary}>
            <Icon name="plus" size={14} /> New code
          </button>
        }
      />
      <Card pad={false}>
        {!list ? (
          <Skeleton />
        ) : list.length === 0 ? (
          <EmptyState icon="tag" title="No discount codes" body="Create one for a launch, a festival or a first-order welcome." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead className="border-b border-line bg-ivory">
                <tr>
                  <th className={th}>Code</th>
                  <th className={th}>Discount</th>
                  <th className={th}>Min. spend</th>
                  <th className={th}>Used</th>
                  <th className={th}>Ends</th>
                  <th className={th}>Status</th>
                  <th className={th} />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {list.map((c) => (
                  <tr key={c.id} className="hover:bg-ivory">
                    <td className={`${td} font-mono font-medium`}>{c.code}</td>
                    <td className={td}>{c.percent_off ? `${c.percent_off}% off` : `${formatPkr(c.amount_off)} off`}</td>
                    <td className={`${td} tabular-nums`}>{Number(c.min_subtotal) > 0 ? formatPkr(c.min_subtotal) : "—"}</td>
                    <td className={`${td} tabular-nums`}>
                      {c.times_used}
                      {c.usage_limit ? ` / ${c.usage_limit}` : ""}
                    </td>
                    <td className={`${td} text-ink-soft`}>{c.ends_at ? formatDate(c.ends_at) : "No end"}</td>
                    <td className={td}>
                      <StatusBadge status={c.is_active ? "active" : "inactive"} label={c.is_active ? "Active" : "Off"} />
                    </td>
                    <td className={`${td} text-right`}>
                      <button type="button" onClick={() => setEditing(c)} className={btn.ghost}>
                        <Icon name="edit" size={15} /> Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {editing && (
        <CouponDrawer
          value={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(msg) => {
            setEditing(null);
            load();
            toast(msg);
          }}
        />
      )}
    </div>
  );
}

const toLocal = (iso: string | null) => (iso ? new Date(iso).toISOString().slice(0, 16) : "");

function CouponDrawer({ value, onClose, onSaved }: { value: Coupon | null; onClose: () => void; onSaved: (m: string) => void }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [kind, setKind] = useState<"percent" | "amount">(value?.amount_off ? "amount" : "percent");
  const [active, setActive] = useState(value?.is_active ?? true);
  const [error, setError] = useState("");

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const n = (k: string) => (String(fd.get(k) || "").trim() === "" ? null : String(fd.get(k)));
    const body = {
      code: String(fd.get("code") || "").toUpperCase(),
      percent_off: kind === "percent" ? n("value") : null,
      amount_off: kind === "amount" ? n("value") : null,
      min_subtotal: n("min_subtotal") || "0",
      usage_limit: n("usage_limit"),
      starts_at: n("starts_at") ? new Date(String(fd.get("starts_at"))).toISOString() : null,
      ends_at: n("ends_at") ? new Date(String(fd.get("ends_at"))).toISOString() : null,
      is_active: active,
    };
    try {
      if (value) await staff.patch(`/coupons/${value.id}/`, body);
      else await staff.post("/coupons/", body);
      onSaved(`${body.code} saved`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    }
  };

  return (
    <Drawer
      title={value ? `Edit ${value.code}` : "New discount code"}
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between">
          {value ? (
            <button
              type="button"
              className={btn.danger}
              onClick={async () => {
                if (!(await confirm({ title: `Delete ${value.code}?`, body: "Shoppers can no longer use this code. Past orders keep their discount." }))) return;
                await staff.del(`/coupons/${value.id}/`).catch(() => toast("Delete failed", "error"));
                onSaved(`${value.code} deleted`);
              }}
            >
              Delete
            </button>
          ) : (
            <span />
          )}
          <button type="submit" form="coupon-form" className={btn.primary}>
            Save code
          </button>
        </div>
      }
    >
      <form id="coupon-form" onSubmit={submit} className="grid gap-4">
        <Field label="Code" htmlFor="code" hint="Customers type this at checkout. Not case-sensitive.">
          <input id="code" name="code" required defaultValue={value?.code} className={`${input} font-mono uppercase`} placeholder="EID15" />
        </Field>
        <fieldset>
          <legend className="mb-1.5 text-[12px] font-medium">Type</legend>
          <div className="grid grid-cols-2 gap-1">
            {(["percent", "amount"] as const).map((k) => (
              <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={`min-h-10 cursor-pointer text-[13px] ${kind === k ? "bg-ink text-white" : "border border-line"}`}>
                {k === "percent" ? "Percentage" : "Fixed amount (Rs.)"}
              </button>
            ))}
          </div>
        </fieldset>
        <Field label={kind === "percent" ? "Percent off" : "Amount off (Rs.)"} htmlFor="value">
          <input id="value" name="value" required inputMode="numeric" defaultValue={value ? String(value.percent_off ?? Math.round(Number(value.amount_off))) : ""} className={input} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Minimum spend (Rs.)" htmlFor="min_subtotal">
            <input id="min_subtotal" name="min_subtotal" inputMode="numeric" defaultValue={value && Number(value.min_subtotal) ? Math.round(Number(value.min_subtotal)) : ""} className={input} />
          </Field>
          <Field label="Total uses allowed" htmlFor="usage_limit" hint="Blank = unlimited">
            <input id="usage_limit" name="usage_limit" inputMode="numeric" defaultValue={value?.usage_limit ?? ""} className={input} />
          </Field>
          <Field label="Starts" htmlFor="starts_at">
            <input id="starts_at" name="starts_at" type="datetime-local" defaultValue={toLocal(value?.starts_at ?? null)} className={input} />
          </Field>
          <Field label="Ends" htmlFor="ends_at">
            <input id="ends_at" name="ends_at" type="datetime-local" defaultValue={toLocal(value?.ends_at ?? null)} className={input} />
          </Field>
        </div>
        <Toggle id="c-active" checked={active} onChange={setActive} label="Active" />
        {error && <p role="alert" className="bg-danger-tint p-3 text-[13px] text-danger">{error}</p>}
      </form>
    </Drawer>
  );
}
