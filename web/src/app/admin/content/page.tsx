"use client";

import Image from "next/image";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { Card, Drawer, EmptyState, Field, PageHeader, Skeleton, StatusBadge, Toggle, btn, input, td, th, useToast, useConfirm, FileInput } from "@/components/admin/ui";
import { Icon } from "@/components/Icon";
import { formatDate } from "@/lib/format";
import { staff, type Campaign, type CmsPage } from "@/lib/staff";

export default function ContentPage() {
  const [tab, setTab] = useState<"hero" | "pages">("hero");
  return (
    <div>
      <PageHeader title="Storefront content" subtitle="The home-page hero and the help pages shoppers read before they buy." />
      <div role="tablist" className="mb-5 flex gap-1">
        {[
          ["hero", "Home hero"],
          ["pages", "Pages"],
        ].map(([k, l]) => (
          <button key={k} role="tab" type="button" aria-selected={tab === k} onClick={() => setTab(k as "hero" | "pages")} className={`min-h-10 cursor-pointer px-4 text-[13px] ${tab === k ? "bg-ink text-white" : "bg-paper text-ink-soft hover:text-ink"}`}>
            {l}
          </button>
        ))}
      </div>
      {tab === "hero" ? <Campaigns /> : <Pages />}
    </div>
  );
}

function Campaigns() {
  const toast = useToast();
  const [list, setList] = useState<Campaign[] | null>(null);
  const [editing, setEditing] = useState<Campaign | "new" | null>(null);
  const load = useCallback(() => staff.get<Campaign[]>("/campaigns/").then(setList).catch(() => setList([])), []);
  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <Card
        title="Hero campaigns"
        actions={
          <button type="button" onClick={() => setEditing("new")} className={btn.ghost}>
            <Icon name="plus" size={15} /> New
          </button>
        }
        pad={false}
      >
        <p className="border-b border-line px-5 py-3 text-[13px] text-ink-soft">The first active campaign (lowest order number) is shown at the top of the home page.</p>
        {!list ? (
          <Skeleton />
        ) : list.length === 0 ? (
          <EmptyState icon="megaphone" title="No campaigns" body="Without one, the home page uses the newest product photo." />
        ) : (
          <ul className="divide-y divide-line">
            {list.map((c) => (
              <li key={c.id} className="flex items-center gap-4 px-5 py-4">
                <span className="relative h-16 w-24 shrink-0 bg-plum">
                  {c.image && <Image src={c.image} alt="" fill sizes="96px" className="object-cover" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-xl">{c.headline}</p>
                  <p className="truncate text-[13px] text-ink-soft">
                    {c.support_line} · Button: “{c.cta_label}” → {c.cta_href}
                  </p>
                </div>
                <StatusBadge status={c.is_active ? "active" : "inactive"} label={c.is_active ? "Live" : "Off"} />
                <button type="button" onClick={() => setEditing(c)} className={btn.ghost}>
                  <Icon name="edit" size={15} /> Edit
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
      {editing && (
        <CampaignDrawer
          value={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
            toast("Campaign saved");
          }}
        />
      )}
    </>
  );
}

function CampaignDrawer({ value, onClose, onSaved }: { value: Campaign | null; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [active, setActive] = useState(value?.is_active ?? true);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("is_active", active ? "true" : "false");
    const f = fd.get("image");
    if (!(f instanceof File) || f.size === 0) fd.delete("image");
    if (!value) fd.set("slug", String(fd.get("title") || "campaign").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + Date.now().toString(36));
    try {
      if (value) await staff.upload(`/campaigns/${value.id}/`, fd, "PATCH");
      else await staff.upload("/campaigns/", fd);
      onSaved();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Save failed", "error");
    }
  };
  return (
    <Drawer
      title={value ? "Edit campaign" : "New campaign"}
      onClose={onClose}
      footer={
        <div className="flex justify-between">
          {value ? (
            <button
              type="button"
              className={btn.danger}
              onClick={async () => {
                if (!(await confirm({ title: "Delete this campaign?", body: "It stops showing on the home page." }))) return;
                await staff.del(`/campaigns/${value.id}/`);
                onSaved();
              }}
            >
              Delete
            </button>
          ) : (
            <span />
          )}
          <button type="submit" form="camp-form" className={btn.primary}>
            Save
          </button>
        </div>
      }
    >
      <form id="camp-form" onSubmit={submit} className="grid gap-4">
        <Field label="Internal name" htmlFor="title">
          <input id="title" name="title" required defaultValue={value?.title} className={input} placeholder="Winter 2026 launch" />
        </Field>
        <Field label="Headline" htmlFor="headline" hint="Large serif text. Keep it to a few words.">
          <input id="headline" name="headline" required maxLength={200} defaultValue={value?.headline} className={input} />
        </Field>
        <Field label="Supporting line" htmlFor="support_line">
          <textarea id="support_line" name="support_line" rows={2} maxLength={300} defaultValue={value?.support_line} className={input} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Button label" htmlFor="cta_label">
            <input id="cta_label" name="cta_label" defaultValue={value?.cta_label ?? "Shop now"} className={input} />
          </Field>
          <Field label="Button link" htmlFor="cta_href">
            <input id="cta_href" name="cta_href" defaultValue={value?.cta_href ?? "/collections/ready-to-wear"} className={input} />
          </Field>
        </div>
        <Field label="Image" htmlFor="image" hint="Landscape or portrait, at least 1600px wide.">
          <FileInput id="image" name="image" current={value?.image} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Order" htmlFor="sort_order">
            <input id="sort_order" name="sort_order" type="number" min={0} defaultValue={value?.sort_order ?? 0} className={input} />
          </Field>
          <div className="flex items-end">
            <Toggle id="camp-active" checked={active} onChange={setActive} label="Live" />
          </div>
        </div>
      </form>
    </Drawer>
  );
}

function Pages() {
  const toast = useToast();
  const [list, setList] = useState<CmsPage[] | null>(null);
  const [editing, setEditing] = useState<CmsPage | "new" | null>(null);
  const load = useCallback(() => staff.get<CmsPage[]>("/pages/").then(setList).catch(() => setList([])), []);
  useEffect(() => {
    load();
  }, [load]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const body = Object.fromEntries(fd.entries());
    const payload = { ...body, is_published: fd.get("is_published") === "on" };
    try {
      if (editing && editing !== "new") await staff.patch(`/pages/${editing.id}/`, payload);
      else await staff.post("/pages/", payload);
      setEditing(null);
      load();
      toast("Page saved");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Save failed", "error");
    }
  };

  const current = editing && editing !== "new" ? editing : null;
  return (
    <>
      <Card
        title="Pages"
        pad={false}
        actions={
          <button type="button" onClick={() => setEditing("new")} className={btn.ghost}>
            <Icon name="plus" size={15} /> New page
          </button>
        }
      >
        {!list ? (
          <Skeleton />
        ) : (
          <table className="w-full">
            <thead className="border-b border-line bg-ivory">
              <tr>
                <th className={th}>Page</th>
                <th className={th}>Updated</th>
                <th className={th}>Status</th>
                <th className={th} />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {list.map((p) => (
                <tr key={p.id}>
                  <td className={td}>
                    <p className="font-medium">{p.title}</p>
                    <p className="text-[12px] text-ink-faint">/{["shipping", "returns", "size-guide", "about"].includes(p.slug) ? (p.slug === "about" ? "about" : p.slug) : `guides/${p.slug}`}</p>
                  </td>
                  <td className={`${td} text-ink-soft`}>{formatDate(p.updated_at)}</td>
                  <td className={td}>
                    <StatusBadge status={p.is_published ? "live" : "hidden"} label={p.is_published ? "Published" : "Hidden"} />
                  </td>
                  <td className={`${td} text-right`}>
                    <button type="button" onClick={() => setEditing(p)} className={btn.ghost}>
                      <Icon name="edit" size={15} /> Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      {editing && (
        <Drawer
          wide
          title={current ? `Edit “${current.title}”` : "New page"}
          onClose={() => setEditing(null)}
          footer={
            <div className="flex justify-end">
              <button type="submit" form="page-form" className={btn.primary}>
                Save page
              </button>
            </div>
          }
        >
          <form id="page-form" onSubmit={submit} className="grid gap-4" key={current?.id ?? "new"}>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Title" htmlFor="p-title">
                <input id="p-title" name="title" required defaultValue={current?.title} className={input} />
              </Field>
              <Field label="Slug" htmlFor="p-slug" hint="shipping, returns, size-guide and about have their own URLs">
                <input id="p-slug" name="slug" required defaultValue={current?.slug} className={input} />
              </Field>
            </div>
            <Field label="Body" htmlFor="p-body" hint="Plain text. Leave a blank line between paragraphs.">
              <textarea id="p-body" name="body" rows={14} defaultValue={current?.body} className={`${input} min-h-72 leading-relaxed`} />
            </Field>
            <Field label="SEO title" htmlFor="p-seo">
              <input id="p-seo" name="seo_title" maxLength={70} defaultValue={current?.seo_title} className={input} />
            </Field>
            <Field label="SEO description" htmlFor="p-seod">
              <textarea id="p-seod" name="seo_description" maxLength={160} rows={2} defaultValue={current?.seo_description} className={input} />
            </Field>
            <label className="flex items-center gap-3 text-[14px]">
              <input type="checkbox" name="is_published" defaultChecked={current?.is_published ?? true} className="h-4 w-4 accent-[var(--plum)]" />
              Published
            </label>
          </form>
        </Drawer>
      )}
    </>
  );
}
