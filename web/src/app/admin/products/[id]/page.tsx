"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Card, Field, PageHeader, Skeleton, StatusBadge, Toggle, btn, input, useToast, useConfirm } from "@/components/admin/ui";
import { Icon } from "@/components/Icon";
import { formatPkr } from "@/lib/format";
import { staff, type StaffCollection, type StaffProduct, type StaffVariant } from "@/lib/staff";

const BLANK: Omit<StaffProduct, "id" | "variants" | "images" | "created_at" | "updated_at"> = {
  title: "",
  slug: "",
  status: "draft",
  short_description: "",
  description: "",
  fabric: "",
  piece_count: 1,
  season: "",
  occasion: "",
  silhouette: "",
  seo_title: "",
  seo_description: "",
  collections: [],
  is_featured: false,
};

const FABRICS = ["lawn", "khaddar", "karandi", "linen", "cambric", "cotton", "chiffon", "organza", "velvet", "jacquard", "silk", "marina"];
const SEASONS = ["summer", "winter", "festive", "all"];
const SIZES = ["XS", "S", "M", "L", "XL", "Unstitched"];

type Row = Partial<StaffVariant> & { _key: string; _dirty?: boolean; _new?: boolean };

export default function ProductEditor() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === "new";
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [form, setForm] = useState(BLANK);
  const [product, setProduct] = useState<StaffProduct | null>(null);
  const [collections, setCollections] = useState<StaffCollection[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loaded, setLoaded] = useState(isNew);

  const hydrate = useCallback((p: StaffProduct) => {
    setProduct(p);
    const { id: _id, variants, images, created_at, updated_at, ...rest } = p;
    void _id; void variants; void images; void created_at; void updated_at;
    setForm(rest);
    setRows(p.variants.map((v) => ({ ...v, _key: String(v.id) })));
    setLoaded(true);
  }, []);

  useEffect(() => {
    staff.get<StaffCollection[]>("/collections/").then(setCollections).catch(() => undefined);
    if (!isNew) staff.get<StaffProduct>(`/products/${id}/`).then(hydrate).catch(() => toast("Product not found", "error"));
  }, [id, isNew, hydrate, toast]);

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k as string]) setErrors((e) => ({ ...e, [k as string]: "" }));
  };

  const save = async (statusOverride?: StaffProduct["status"]) => {
    if (!form.title.trim()) {
      setErrors({ title: "Give the product a name" });
      document.getElementById("title")?.focus();
      return;
    }
    setSaving(true);
    const body = { ...form, ...(statusOverride ? { status: statusOverride } : {}) };
    try {
      if (isNew) {
        const p = await staff.post<StaffProduct>("/products/", body);
        toast("Product created — now add sizes and photos");
        router.replace(`/admin/products/${p.id}`);
        return;
      }
      const p = await staff.patch<StaffProduct>(`/products/${id}/`, body);
      await saveVariants(p.slug);
      const fresh = await staff.get<StaffProduct>(`/products/${id}/`);
      hydrate(fresh);
      toast("Saved");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Save failed", "error");
    } finally {
      setSaving(false);
    }
  };

  const saveVariants = async (slug: string) => {
    for (const r of rows) {
      if (!r._dirty) continue;
      const body = {
        product: Number(id),
        sku: r.sku || `${slug}-${r.color || "x"}-${r.size || "os"}`.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 64),
        size: r.size || "",
        color: r.color || "",
        color_hex: r.color_hex || "#000000",
        price: r.price || "0",
        compare_at_price: r.compare_at_price || null,
        stock: Number(r.stock || 0),
        is_active: r.is_active ?? true,
      };
      if (r._new) await staff.post("/variants/", body);
      else await staff.patch(`/variants/${r.id}/`, body);
    }
  };

  const remove = async () => {
    if (!(await confirm({ title: "Delete this product?", body: "If it has past orders it is hidden instead, so order history stays intact." }))) return;
    const res = await staff.del<{ archived?: boolean } | null>(`/products/${id}/`);
    toast(res && "archived" in res ? "Product hidden (it has past orders)" : "Product deleted");
    router.replace("/admin/products");
  };

  const duplicate = async () => {
    const p = await staff.post<StaffProduct>(`/products/${id}/duplicate/`);
    toast("Duplicated as a draft");
    router.push(`/admin/products/${p.id}`);
  };

  if (!loaded) return <Skeleton rows={10} />;

  const dirtyVariants = rows.some((r) => r._dirty);

  return (
    <div className="pb-24">
      <Link href="/admin/products" className="mb-4 inline-flex items-center gap-1 text-[13px] text-ink-soft hover:text-ink">
        <Icon name="arrow-left" size={14} /> Products
      </Link>
      <PageHeader
        title={isNew ? "New product" : form.title || "Untitled"}
        subtitle={
          !isNew && product ? (
            <span className="flex items-center gap-3">
              <StatusBadge status={form.status} label={form.status} />
              <a href={`/products/${product.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-plum hover:underline">
                <Icon name="eye" size={14} /> View on store
              </a>
            </span>
          ) : (
            "Start with the basics. Sizes and photos come next."
          )
        }
        actions={
          !isNew && (
            <>
              <button type="button" onClick={duplicate} className={btn.ghost}>
                <Icon name="copy" size={16} /> Duplicate
              </button>
              <button type="button" onClick={remove} className={btn.danger}>
                <Icon name="trash" size={14} /> Delete
              </button>
            </>
          )
        }
      />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card title="Basics">
            <div className="grid gap-4">
              <Field label="Title" htmlFor="title" error={errors.title}>
                <input id="title" value={form.title} onChange={(e) => set("title", e.target.value)} className={input} placeholder="Embroidered Khaddar 2 Piece" aria-invalid={!!errors.title} />
              </Field>
              <Field label="Short description" htmlFor="short" hint={`${form.short_description.length}/300 · shown under the title on the product page`}>
                <input id="short" maxLength={300} value={form.short_description} onChange={(e) => set("short_description", e.target.value)} className={input} />
              </Field>
              <Field label="Full description" htmlFor="desc" hint="Fabric feel, what’s included piece by piece, fit notes.">
                <textarea id="desc" rows={7} value={form.description} onChange={(e) => set("description", e.target.value)} className={`${input} min-h-40`} />
              </Field>
            </div>
          </Card>

          {!isNew && product && <Images product={product} onChange={hydrate} />}

          {!isNew && (
            <Card title="Sizes, colours & stock" actions={dirtyVariants && <span className="text-[12px] text-warning">Unsaved changes</span>}>
              <VariantGenerator
                slug={form.slug}
                onAdd={(newRows) => setRows((r) => [...r, ...newRows])}
                existing={rows}
              />
              <VariantTable rows={rows} setRows={setRows} onDeleted={(rid) => setRows((r) => r.filter((x) => x.id !== rid))} />
            </Card>
          )}

          <Card title="Search engine listing">
            <div className="mb-5 border border-line bg-white p-4">
              <p className="text-[12px] text-[#1a7f37]">wansi.pk › products › {form.slug || "product-url"}</p>
              <p className="mt-1 truncate text-[18px] text-[#1a0dab]">{form.seo_title || form.title || "Product title"} | Wansi</p>
              <p className="mt-1 line-clamp-2 text-[13px] text-ink-soft">{form.seo_description || form.short_description || "Add a description so shoppers know what they’ll find."}</p>
            </div>
            <div className="grid gap-4">
              <Field label="Page title" htmlFor="seo_title" hint={`${form.seo_title.length}/70`}>
                <input id="seo_title" maxLength={70} value={form.seo_title} onChange={(e) => set("seo_title", e.target.value)} className={input} />
              </Field>
              <Field label="Meta description" htmlFor="seo_desc" hint={`${form.seo_description.length}/160`}>
                <textarea id="seo_desc" maxLength={160} rows={2} value={form.seo_description} onChange={(e) => set("seo_description", e.target.value)} className={input} />
              </Field>
              <Field label="URL slug" htmlFor="slug" hint="Leave blank to generate from the title.">
                <input id="slug" value={form.slug} onChange={(e) => set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} className={input} />
              </Field>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Status">
            <div className="grid grid-cols-3 gap-1">
              {(["draft", "live", "hidden"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => set("status", s)}
                  aria-pressed={form.status === s}
                  className={`min-h-10 cursor-pointer text-[13px] capitalize ${form.status === s ? "bg-ink text-white" : "border border-line text-ink-soft hover:border-ink"}`}
                >
                  {s}
                </button>
              ))}
            </div>
            <p className="mt-3 text-[12px] text-ink-faint">
              {form.status === "live" ? "Visible on the store." : form.status === "draft" ? "Only staff can see drafts." : "Hidden from the store and search."}
            </p>
            <div className="mt-4 border-t border-line pt-4">
              <Toggle id="featured" checked={form.is_featured} onChange={(v) => set("is_featured", v)} label="Feature on home page" />
            </div>
          </Card>

          <Card title="Attributes">
            <div className="grid gap-4">
              <Field label="Fabric" htmlFor="fabric">
                <input id="fabric" list="fabrics" value={form.fabric} onChange={(e) => set("fabric", e.target.value.toLowerCase())} className={input} />
                <datalist id="fabrics">
                  {FABRICS.map((f) => (
                    <option key={f} value={f} />
                  ))}
                </datalist>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Pieces" htmlFor="pieces">
                  <select id="pieces" value={form.piece_count} onChange={(e) => set("piece_count", Number(e.target.value))} className={input}>
                    {[1, 2, 3, 4].map((n) => (
                      <option key={n} value={n}>
                        {n} piece
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Season" htmlFor="season">
                  <select id="season" value={form.season} onChange={(e) => set("season", e.target.value)} className={input}>
                    <option value="">—</option>
                    {SEASONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <Field label="Occasion" htmlFor="occasion">
                <input id="occasion" value={form.occasion} onChange={(e) => set("occasion", e.target.value)} placeholder="everyday, festive, formal" className={input} />
              </Field>
              <Field label="Silhouette" htmlFor="silhouette">
                <input id="silhouette" value={form.silhouette} onChange={(e) => set("silhouette", e.target.value)} placeholder="straight shirt, A-line, kaftan" className={input} />
              </Field>
            </div>
          </Card>

          <Card title="Collections">
            {collections.length === 0 ? (
              <p className="text-[13px] text-ink-soft">No collections yet.</p>
            ) : (
              <ul className="space-y-1">
                {collections.map((c) => {
                  const on = form.collections.includes(c.id);
                  return (
                    <li key={c.id}>
                      <label className="flex min-h-9 cursor-pointer items-center gap-3 text-[14px]">
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() => set("collections", on ? form.collections.filter((x) => x !== c.id) : [...form.collections, c.id])}
                          className="h-4 w-4 accent-[var(--plum)]"
                        />
                        {c.title}
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 backdrop-blur lg:left-[248px]">
        <div className="mx-auto flex max-w-[1280px] items-center justify-end gap-3 px-4 py-3 md:px-8">
          <Link href="/admin/products" className={btn.ghost}>
            Cancel
          </Link>
          {form.status !== "live" && !isNew && (
            <button type="button" disabled={saving} onClick={() => save("live")} className={btn.outline}>
              Save & publish
            </button>
          )}
          <button type="button" disabled={saving} onClick={() => save()} className={btn.primary}>
            {saving ? "Saving…" : isNew ? "Create product" : "Save changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Images ---------------- */

function Images({ product, onChange }: { product: StaffProduct; onChange: (p: StaffProduct) => void }) {
  const toast = useToast();
  const confirm = useConfirm();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const refresh = async () => onChange(await staff.get<StaffProduct>(`/products/${product.id}/`));

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    const fd = new FormData();
    Array.from(files).forEach((f) => fd.append("images", f));
    setUploading(true);
    try {
      onChange(await staff.upload<StaffProduct>(`/products/${product.id}/images/`, fd));
      toast(`${files.length} photo${files.length > 1 ? "s" : ""} added`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Upload failed", "error");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <Card title="Photos" actions={<span className="text-[12px] text-ink-faint">3:4 portrait, at least 1200px tall</span>}>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {product.images.map((img) => (
          <div key={img.id} className="group relative aspect-[3/4] overflow-hidden bg-sand">
            <Image src={img.image} alt={img.alt} fill sizes="160px" className="object-cover" />
            {img.is_primary && <span className="absolute left-2 top-2 bg-ink px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-white">Main</span>}
            <div className="absolute inset-x-0 bottom-0 flex justify-end gap-1 bg-gradient-to-t from-ink/70 to-transparent p-2 opacity-100 transition md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
              {!img.is_primary && (
                <button
                  type="button"
                  onClick={async () => {
                    await staff.patch(`/images/${img.id}/`, { is_primary: true });
                    refresh();
                  }}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center bg-white text-ink"
                  aria-label="Make main photo"
                  title="Make main photo"
                >
                  <Icon name="star" size={14} />
                </button>
              )}
              <button
                type="button"
                onClick={async () => {
                  if (!(await confirm({ title: "Remove this photo?", confirmLabel: "Remove" }))) return;
                  await staff.del(`/images/${img.id}/`);
                  refresh();
                }}
                className="flex h-8 w-8 cursor-pointer items-center justify-center bg-white text-danger"
                aria-label="Remove photo"
              >
                <Icon name="trash" size={14} />
              </button>
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="flex aspect-[3/4] cursor-pointer flex-col items-center justify-center gap-2 border border-dashed border-line-strong text-[13px] text-ink-soft hover:border-ink hover:text-ink"
        >
          <Icon name="upload" size={22} />
          {uploading ? "Uploading…" : "Add photos"}
        </button>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => upload(e.target.files)} />
      </div>
    </Card>
  );
}

/* ---------------- Variants ---------------- */

function VariantGenerator({ slug, onAdd, existing }: { slug: string; onAdd: (rows: Row[]) => void; existing: Row[] }) {
  const [open, setOpen] = useState(existing.length === 0);
  const [color, setColor] = useState("");
  const [hex, setHex] = useState("#4a1942");
  const [sizes, setSizes] = useState<string[]>(["S", "M", "L"]);
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("10");

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={`${btn.ghost} mb-4 border border-dashed border-line-strong`}>
        <Icon name="plus" size={16} /> Add a colour in several sizes
      </button>
    );
  }
  return (
    <div className="mb-5 bg-ivory p-4">
      <p className="mb-3 text-[13px] font-medium">Quick add — one colour, many sizes</p>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr_1fr]">
        <Field label="Colour name" htmlFor="g-color">
          <input id="g-color" value={color} onChange={(e) => setColor(e.target.value)} placeholder="Plum" className={input} />
        </Field>
        <Field label="Swatch" htmlFor="g-hex">
          <input id="g-hex" type="color" value={hex} onChange={(e) => setHex(e.target.value)} className="h-10 w-14 cursor-pointer border border-line-strong bg-white p-1" />
        </Field>
        <Field label="Price (Rs.)" htmlFor="g-price">
          <input id="g-price" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))} className={input} />
        </Field>
        <Field label="Stock each" htmlFor="g-stock">
          <input id="g-stock" inputMode="numeric" value={stock} onChange={(e) => setStock(e.target.value.replace(/\D/g, ""))} className={input} />
        </Field>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {SIZES.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={sizes.includes(s)}
            onClick={() => setSizes(sizes.includes(s) ? sizes.filter((x) => x !== s) : [...sizes, s])}
            className={`min-h-9 min-w-10 cursor-pointer border px-2 text-[13px] ${sizes.includes(s) ? "border-ink bg-ink text-white" : "border-line-strong"}`}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          disabled={!color || !price || sizes.length === 0}
          onClick={() => {
            const base = (slug || "WN").toUpperCase().slice(0, 40);
            onAdd(
              sizes.map((s) => ({
                _key: `new-${color}-${s}-${Math.random()}`,
                _new: true,
                _dirty: true,
                sku: `${base}-${color.slice(0, 3).toUpperCase()}-${s.toUpperCase().slice(0, 4)}`,
                size: s,
                color,
                color_hex: hex,
                price,
                compare_at_price: null,
                stock: Number(stock || 0),
                is_active: true,
              }))
            );
            setColor("");
            setOpen(false);
          }}
          className={btn.dark}
        >
          Add {sizes.length} variants
        </button>
        <button type="button" onClick={() => setOpen(false)} className={btn.ghost}>
          Close
        </button>
      </div>
    </div>
  );
}

function VariantTable({ rows, setRows, onDeleted }: { rows: Row[]; setRows: React.Dispatch<React.SetStateAction<Row[]>>; onDeleted: (id: number) => void }) {
  const toast = useToast();
  const confirm = useConfirm();
  const edit = (key: string, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r._key === key ? { ...r, ...patch, _dirty: true } : r)));
  if (rows.length === 0) return <p className="text-[13px] text-ink-soft">No sizes yet. Add at least one to sell this product.</p>;
  const cell = "border border-line bg-white px-2 py-1.5 text-[13px] focus:border-plum focus:outline-none w-full";
  return (
    <div className="-mx-5 overflow-x-auto">
      <table className="w-full min-w-[760px] text-[13px]">
        <thead className="border-y border-line bg-ivory text-left text-[11px] uppercase tracking-[0.1em] text-ink-soft">
          <tr>
            <th className="px-5 py-2 font-medium">Colour</th>
            <th className="px-2 py-2 font-medium">Size</th>
            <th className="px-2 py-2 font-medium">SKU</th>
            <th className="px-2 py-2 font-medium">Price</th>
            <th className="px-2 py-2 font-medium">Compare at</th>
            <th className="px-2 py-2 font-medium">Stock</th>
            <th className="px-2 py-2 font-medium">On sale</th>
            <th className="px-5 py-2" />
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((r) => (
            <tr key={r._key} className={r._dirty ? "bg-warning-tint/40" : ""}>
              <td className="px-5 py-2">
                <div className="flex items-center gap-2">
                  <input type="color" aria-label="Swatch colour" value={r.color_hex || "#000000"} onChange={(e) => edit(r._key, { color_hex: e.target.value })} className="h-8 w-8 shrink-0 cursor-pointer border border-line p-0.5" />
                  <input aria-label="Colour" value={r.color || ""} onChange={(e) => edit(r._key, { color: e.target.value })} className={cell} />
                </div>
              </td>
              <td className="px-2 py-2 w-20">
                <input aria-label="Size" value={r.size || ""} onChange={(e) => edit(r._key, { size: e.target.value })} className={cell} />
              </td>
              <td className="px-2 py-2">
                <input aria-label="SKU" value={r.sku || ""} onChange={(e) => edit(r._key, { sku: e.target.value.toUpperCase() })} className={`${cell} font-mono text-[12px]`} />
              </td>
              <td className="px-2 py-2 w-28">
                <input aria-label="Price" inputMode="numeric" value={r.price ? String(Math.round(Number(r.price))) : ""} onChange={(e) => edit(r._key, { price: e.target.value.replace(/\D/g, "") })} className={cell} />
              </td>
              <td className="px-2 py-2 w-28">
                <input aria-label="Compare-at price" inputMode="numeric" placeholder="—" value={r.compare_at_price ? String(Math.round(Number(r.compare_at_price))) : ""} onChange={(e) => edit(r._key, { compare_at_price: e.target.value.replace(/\D/g, "") || null })} className={cell} />
              </td>
              <td className="px-2 py-2 w-20">
                <input aria-label="Stock" inputMode="numeric" value={r.stock ?? 0} onChange={(e) => edit(r._key, { stock: Number(e.target.value.replace(/\D/g, "") || 0) })} className={`${cell} ${Number(r.stock) === 0 ? "text-danger" : ""}`} />
              </td>
              <td className="px-2 py-2">
                <input type="checkbox" aria-label="Active" checked={r.is_active ?? true} onChange={(e) => edit(r._key, { is_active: e.target.checked })} className="h-4 w-4 accent-[var(--plum)]" />
              </td>
              <td className="px-5 py-2 text-right">
                <button
                  type="button"
                  aria-label="Remove variant"
                  onClick={async () => {
                    if (r._new) {
                      setRows((rs) => rs.filter((x) => x._key !== r._key));
                      return;
                    }
                    if (!(await confirm({ title: `Remove ${r.color} / ${r.size}?`, body: "Variants with past orders are switched off instead.", confirmLabel: "Remove" }))) return;
                    const res = await staff.del<{ deactivated?: boolean } | null>(`/variants/${r.id}/`);
                    if (res && "deactivated" in res) {
                      setRows((rs) => rs.map((x) => (x._key === r._key ? { ...x, is_active: false } : x)));
                      toast("Variant has past orders — switched off instead");
                    } else onDeleted(r.id!);
                  }}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center text-ink-faint hover:text-danger"
                >
                  <Icon name="trash" size={15} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="px-5 pt-3 text-[12px] text-ink-faint">
        Total stock {rows.reduce((n, r) => n + Number(r.stock || 0), 0)} · from {formatPkr(Math.min(...rows.map((r) => Number(r.price || 0))))}. Changes save with “Save changes”.
      </p>
    </div>
  );
}
