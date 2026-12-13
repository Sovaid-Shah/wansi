"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { Card, Drawer, EmptyState, Field, PageHeader, Skeleton, StatusBadge, Toggle, btn, input, td, th, useToast, useConfirm, FileInput } from "@/components/admin/ui";
import { Icon } from "@/components/Icon";
import { staff, type StaffCollection } from "@/lib/staff";

export default function CollectionsPage() {
  const toast = useToast();
  const [list, setList] = useState<StaffCollection[] | null>(null);
  const [editing, setEditing] = useState<StaffCollection | "new" | null>(null);
  const load = useCallback(() => staff.get<StaffCollection[]>("/collections/").then(setList).catch(() => setList([])), []);
  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <PageHeader
        title="Collections"
        subtitle="Groupings shown in the main menu and on the home page. Order controls their position."
        actions={
          <button type="button" onClick={() => setEditing("new")} className={btn.primary}>
            <Icon name="plus" size={14} /> New collection
          </button>
        }
      />
      <Card pad={false}>
        {!list ? (
          <Skeleton />
        ) : list.length === 0 ? (
          <EmptyState icon="layers" title="No collections" />
        ) : (
          <div className="overflow-x-auto">
          <table className="w-full min-w-[560px]">
            <thead className="border-b border-line bg-ivory">
              <tr>
                <th className={th}>Collection</th>
                <th className={th}>Products</th>
                <th className={th}>Order</th>
                <th className={th}>Status</th>
                <th className={th} />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {list.map((c) => (
                <tr key={c.id} className="hover:bg-ivory">
                  <td className={td}>
                    <div className="flex items-center gap-3">
                      <span className="relative h-12 w-12 shrink-0 bg-sand">
                        {c.hero_image && <Image src={c.hero_image} alt="" fill sizes="48px" className="object-cover" />}
                      </span>
                      <div>
                        <p className="font-medium">{c.title}</p>
                        <p className="text-[12px] text-ink-faint">/collections/{c.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className={`${td} tabular-nums`}>
                    <Link href={`/admin/products?collection=${c.id}`} className="hover:text-plum">
                      {c.product_count}
                    </Link>
                  </td>
                  <td className={`${td} tabular-nums`}>{c.sort_order}</td>
                  <td className={td}>
                    <StatusBadge status={c.is_published ? "live" : "hidden"} label={c.is_published ? "Published" : "Hidden"} />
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
        <CollectionDrawer
          value={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
            toast("Collection saved");
          }}
        />
      )}
    </div>
  );
}

function CollectionDrawer({ value, onClose, onSaved }: { value: StaffCollection | null; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [published, setPublished] = useState(value?.is_published ?? true);
  const [saving, setSaving] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("is_published", published ? "true" : "false");
    const file = fd.get("hero_image");
    if (!(file instanceof File) || file.size === 0) fd.delete("hero_image");
    setSaving(true);
    try {
      if (value) await staff.upload(`/collections/${value.id}/`, fd, "PATCH");
      else await staff.upload("/collections/", fd);
      onSaved();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Save failed", "error");
    } finally {
      setSaving(false);
    }
  };
  return (
    <Drawer
      title={value ? "Edit collection" : "New collection"}
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between">
          {value ? (
            <button
              type="button"
              className={btn.danger}
              onClick={async () => {
                if (!(await confirm({ title: "Delete this collection?", body: "Products stay in your catalogue. They are only removed from this collection." }))) return;
                await staff.del(`/collections/${value.id}/`);
                onSaved();
              }}
            >
              Delete
            </button>
          ) : (
            <span />
          )}
          <button type="submit" form="col-form" disabled={saving} className={btn.primary}>
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      }
    >
      <form id="col-form" onSubmit={submit} className="grid gap-4">
        <Field label="Title" htmlFor="c-title">
          <input id="c-title" name="title" required defaultValue={value?.title} className={input} />
        </Field>
        <Field label="URL slug" htmlFor="c-slug" hint="Leave blank to generate.">
          <input id="c-slug" name="slug" defaultValue={value?.slug} className={input} />
        </Field>
        <Field label="Intro" htmlFor="c-intro" hint="One line under the title on the collection page.">
          <input id="c-intro" name="intro" maxLength={300} defaultValue={value?.intro} className={input} />
        </Field>
        <Field label="Description" htmlFor="c-desc" hint="Shown at the bottom of the page — good for SEO.">
          <textarea id="c-desc" name="description" rows={4} defaultValue={value?.description} className={input} />
        </Field>
        <Field label="Cover image" htmlFor="c-img" hint="Optional. Without one, the newest product photo is used.">
          <FileInput id="c-img" name="hero_image" current={value?.hero_image} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Menu order" htmlFor="c-order">
            <input id="c-order" name="sort_order" type="number" min={0} defaultValue={value?.sort_order ?? 0} className={input} />
          </Field>
          <div className="flex items-end">
            <Toggle id="c-pub" checked={published} onChange={setPublished} label="Published" />
          </div>
        </div>
        <Field label="SEO title" htmlFor="c-seo" hint="Max 70 characters">
          <input id="c-seo" name="seo_title" maxLength={70} defaultValue={value?.seo_title} className={input} />
        </Field>
        <Field label="SEO description" htmlFor="c-seod" hint="Max 160 characters">
          <textarea id="c-seod" name="seo_description" maxLength={160} rows={2} defaultValue={value?.seo_description} className={input} />
        </Field>
      </form>
    </Drawer>
  );
}
