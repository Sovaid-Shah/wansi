"use client";

import { useCallback, useEffect, useState } from "react";
import { Card, PageHeader, Skeleton, btn, td, th, useToast, useConfirm } from "@/components/admin/ui";
import { Icon } from "@/components/Icon";
import { staff, type Zone } from "@/lib/staff";

type Draft = Omit<Zone, "id"> & { id?: number; _key: string; _dirty?: boolean };

export default function ShippingPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const [rows, setRows] = useState<Draft[] | null>(null);
  const load = useCallback(
    () => staff.get<Zone[]>("/shipping-zones/").then((z) => setRows(z.map((x) => ({ ...x, _key: String(x.id) })))).catch(() => setRows([])),
    []
  );
  useEffect(() => {
    load();
  }, [load]);

  const edit = (key: string, patch: Partial<Draft>) => setRows((rs) => rs!.map((r) => (r._key === key ? { ...r, ...patch, _dirty: true } : r)));
  const save = async () => {
    try {
      for (const r of rows || []) {
        if (!r._dirty) continue;
        const body = { name: r.name || r.city, city: r.city, fee: r.fee || "0", free_over: r.free_over || null, is_active: r.is_active };
        if (r.id) await staff.patch(`/shipping-zones/${r.id}/`, body);
        else await staff.post("/shipping-zones/", body);
      }
      toast("Delivery zones saved");
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Save failed", "error");
    }
  };
  const cell = "w-full border border-line bg-white px-2 py-2 text-[14px] focus:border-plum focus:outline-none";

  return (
    <div>
      <PageHeader
        title="Delivery zones"
        subtitle={
          <>
            Fee per city, with a free-delivery threshold. Cities not listed use the <strong>Default</strong> row.
          </>
        }
        actions={
          <>
            <button
              type="button"
              onClick={() => setRows((rs) => [...(rs || []), { _key: `n${Date.now()}`, name: "", city: "", fee: "250", free_over: "5000", is_active: true, _dirty: true }])}
              className={btn.outline}
            >
              <Icon name="plus" size={14} /> Add city
            </button>
            <button type="button" onClick={save} disabled={!rows?.some((r) => r._dirty)} className={btn.primary}>
              Save changes
            </button>
          </>
        }
      />
      <Card pad={false}>
        {!rows ? (
          <Skeleton />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead className="border-b border-line bg-ivory">
                <tr>
                  <th className={th}>City</th>
                  <th className={th}>Delivery fee (Rs.)</th>
                  <th className={th}>Free over (Rs.)</th>
                  <th className={th}>Active</th>
                  <th className={th} />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((r) => (
                  <tr key={r._key} className={r._dirty ? "bg-warning-tint/40" : ""}>
                    <td className={td}>
                      <input aria-label="City" value={r.city} onChange={(e) => edit(r._key, { city: e.target.value, name: e.target.value })} className={cell} />
                    </td>
                    <td className={td}>
                      <input aria-label="Fee" inputMode="numeric" value={String(Math.round(Number(r.fee || 0)))} onChange={(e) => edit(r._key, { fee: e.target.value.replace(/\D/g, "") })} className={cell} />
                    </td>
                    <td className={td}>
                      <input aria-label="Free over" inputMode="numeric" placeholder="Never free" value={r.free_over ? String(Math.round(Number(r.free_over))) : ""} onChange={(e) => edit(r._key, { free_over: e.target.value.replace(/\D/g, "") || null })} className={cell} />
                    </td>
                    <td className={td}>
                      <input type="checkbox" aria-label="Active" checked={r.is_active} onChange={(e) => edit(r._key, { is_active: e.target.checked })} className="h-4 w-4 accent-[var(--plum)]" />
                    </td>
                    <td className={`${td} text-right`}>
                      {r.city !== "Default" && (
                        <button
                          type="button"
                          aria-label={`Remove ${r.city}`}
                          onClick={async () => {
                            if (r.id) {
                              if (!(await confirm({ title: `Remove ${r.city}?`, body: "Orders to this city will use the Default fee.", confirmLabel: "Remove" }))) return;
                              await staff.del(`/shipping-zones/${r.id}/`);
                            }
                            setRows((rs) => rs!.filter((x) => x._key !== r._key));
                          }}
                          className="flex h-9 w-9 cursor-pointer items-center justify-center text-ink-faint hover:text-danger"
                        >
                          <Icon name="trash" size={15} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
