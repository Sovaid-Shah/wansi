"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { useAuth } from "@/lib/auth";
import { checkCoupon, checkout, quoteShipping } from "@/lib/cart";
import { api } from "@/lib/client";
import { formatPkr, isValidPkPhone } from "@/lib/format";
import { useShop } from "@/lib/shop";

const CITIES = [
  "Karachi",
  "Lahore",
  "Islamabad",
  "Rawalpindi",
  "Faisalabad",
  "Multan",
  "Peshawar",
  "Quetta",
  "Sialkot",
  "Gujranwala",
  "Hyderabad",
  "Bahawalpur",
  "Sargodha",
  "Abbottabad",
];

type Address = { id: number; label: string; line: string; city: string; area: string; is_default: boolean };
type Errors = Partial<Record<"customer_name" | "customer_phone" | "customer_email" | "address_line" | "city", string>>;

export default function CheckoutPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { cart, refreshCart } = useShop();
  const idemKey = useRef<string>("");
  const [form, setForm] = useState({
    customer_name: "",
    customer_phone: "",
    customer_email: "",
    address_line: "",
    city: "",
    area: "",
    notes: "",
  });
  const [otherCity, setOtherCity] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [quote, setQuote] = useState<{ shipping_fee: string; discount: string; total: string } | null>(null);
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<{ code: string; discount: string } | null>(null);
  const [couponMsg, setCouponMsg] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!idemKey.current) idemKey.current = crypto.randomUUID();
  }, []);

  // Prefill from account
  useEffect(() => {
    if (!user) return;
    setForm((f) => ({
      ...f,
      customer_name: f.customer_name || user.name,
      customer_phone: f.customer_phone || user.phone,
      customer_email: f.customer_email || user.email,
    }));
    api<Address[]>("/account/addresses/")
      .then((list) => {
        setAddresses(list);
        const def = list.find((a) => a.is_default) || list[0];
        if (def) applyAddress(def);
      })
      .catch(() => undefined);
  }, [user]);

  const applyAddress = (a: Address) => {
    setForm((f) => ({ ...f, address_line: a.line, city: a.city, area: a.area }));
    setOtherCity(!CITIES.includes(a.city));
  };

  const subtotal = Number(cart?.subtotal || 0);

  useEffect(() => {
    if (!cart || cart.items.length === 0) return;
    const id = setTimeout(() => {
      quoteShipping(form.city || "Default", coupon?.code || "")
        .then(setQuote)
        .catch(() => setQuote(null));
    }, 250);
    return () => clearTimeout(id);
  }, [form.city, coupon, cart]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm({ ...form, [k]: e.target.value });
    if (errors[k as keyof Errors]) setErrors({ ...errors, [k]: undefined });
  };

  const validate = (): Errors => {
    const e: Errors = {};
    if (form.customer_name.trim().length < 2) e.customer_name = "Please enter your full name";
    if (!isValidPkPhone(form.customer_phone)) e.customer_phone = "Enter a mobile number like 0300 1234567";
    if (form.customer_email && !/^\S+@\S+\.\S+$/.test(form.customer_email)) e.customer_email = "That email doesn’t look right";
    if (form.address_line.trim().length < 6) e.address_line = "Add house, street and block so the rider can find you";
    if (!form.city.trim()) e.city = "Choose your city";
    return e;
  };

  const applyCoupon = async () => {
    setCouponMsg("");
    if (!couponInput.trim()) return;
    try {
      const res = await checkCoupon(couponInput.trim());
      setCoupon({ code: res.code, discount: res.discount });
      setCouponMsg(`${res.code} applied — you save ${formatPkr(res.discount)}`);
    } catch (e) {
      setCoupon(null);
      setCouponMsg(e instanceof Error ? e.message : "That code didn’t work");
    }
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) {
      const first = Object.keys(errs)[0];
      document.getElementById(first)?.focus();
      return;
    }
    setPending(true);
    setError("");
    try {
      const order = await checkout(
        {
          ...form,
          customer_phone: form.customer_phone.replace(/\s|-/g, ""),
          coupon_code: coupon?.code || "",
          payment_method: "cod",
        },
        idemKey.current
      );
      await refreshCart();
      router.push(`/order/${order.order_number}?new=1`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "We couldn't place your order. Please try again.");
      setPending(false);
    }
  }

  const total = useMemo(() => {
    if (quote) return Number(quote.total);
    return subtotal - Number(coupon?.discount || 0);
  }, [quote, subtotal, coupon]);

  if (cart && cart.items.length === 0 && !pending) {
    return (
      <div className="mx-auto max-w-xl px-4 py-28 text-center">
        <h1 className="text-[42px]">Checkout</h1>
        <p className="mt-3 text-ink-soft">Your bag is empty, so there’s nothing to check out yet.</p>
        <Link href="/shop" className="btn btn-primary mt-8">
          Shop new in
        </Link>
      </div>
    );
  }

  const fieldErr = (k: keyof Errors) =>
    errors[k] ? (
      <p id={`${k}-error`} className="mt-1.5 text-[13px] text-danger">
        {errors[k]}
      </p>
    ) : null;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-10 md:px-8">
      <div className="flex items-center justify-between">
        <h1 className="text-[42px] md:text-[52px]">Checkout</h1>
        <p className="hidden items-center gap-2 text-[13px] text-ink-soft sm:flex">
          <Icon name="lock" size={16} /> Secure checkout
        </p>
      </div>
      {!user && (
        <p className="mt-3 text-[14px] text-ink-soft">
          Have an account?{" "}
          <Link href="/account?next=/checkout" className="text-plum underline underline-offset-4">
            Sign in
          </Link>{" "}
          for faster checkout — or continue as a guest.
        </p>
      )}

      <form onSubmit={onSubmit} noValidate className="mt-10 grid gap-12 lg:grid-cols-[1fr_400px]">
        <div className="space-y-12">
          <section aria-labelledby="contact-h">
            <h2 id="contact-h" className="flex items-center gap-3 text-2xl">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-plum font-sans text-[13px] text-white">1</span>
              Contact
            </h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="customer_name" className="field-label">Full name</label>
                <input id="customer_name" autoComplete="name" value={form.customer_name} onChange={set("customer_name")} aria-invalid={!!errors.customer_name} aria-describedby={errors.customer_name ? "customer_name-error" : undefined} className="field" />
                {fieldErr("customer_name")}
              </div>
              <div>
                <label htmlFor="customer_phone" className="field-label">Mobile number</label>
                <input id="customer_phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="0300 1234567" value={form.customer_phone} onChange={set("customer_phone")} aria-invalid={!!errors.customer_phone} aria-describedby={errors.customer_phone ? "customer_phone-error" : "phone-help"} className="field" />
                {fieldErr("customer_phone") || (
                  <p id="phone-help" className="mt-1.5 text-[12px] text-ink-soft">We call or WhatsApp to confirm COD orders.</p>
                )}
              </div>
              <div>
                <label htmlFor="customer_email" className="field-label">Email <span className="normal-case tracking-normal text-ink-faint">(optional)</span></label>
                <input id="customer_email" type="email" autoComplete="email" value={form.customer_email} onChange={set("customer_email")} aria-invalid={!!errors.customer_email} className="field" />
                {fieldErr("customer_email")}
              </div>
            </div>
          </section>

          <section aria-labelledby="delivery-h">
            <h2 id="delivery-h" className="flex items-center gap-3 text-2xl">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-plum font-sans text-[13px] text-white">2</span>
              Delivery address
            </h2>
            {addresses.length > 0 && (
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {addresses.map((a) => {
                  const active = form.address_line === a.line && form.city === a.city;
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => applyAddress(a)}
                      aria-pressed={active}
                      className={`cursor-pointer border p-4 text-left text-[13px] transition ${active ? "border-plum bg-plum-tint" : "border-line-strong hover:border-ink"}`}
                    >
                      <span className="eyebrow text-ink">{a.label}</span>
                      <span className="mt-1 block text-ink-soft">{a.line}, {a.area && `${a.area}, `}{a.city}</span>
                    </button>
                  );
                })}
              </div>
            )}
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="address_line" className="field-label">Address</label>
                <input id="address_line" autoComplete="street-address" placeholder="House 12, Street 4, Block B" value={form.address_line} onChange={set("address_line")} aria-invalid={!!errors.address_line} className="field" />
                {fieldErr("address_line")}
              </div>
              <div>
                <label htmlFor="city" className="field-label">City</label>
                {otherCity ? (
                  <div className="flex gap-2">
                    <input id="city" autoComplete="address-level2" value={form.city} onChange={set("city")} aria-invalid={!!errors.city} className="field" placeholder="Your city" />
                    <button type="button" onClick={() => { setOtherCity(false); setForm({ ...form, city: "" }); }} className="shrink-0 cursor-pointer px-2 text-[12px] underline">List</button>
                  </div>
                ) : (
                  <select
                    id="city"
                    value={form.city}
                    onChange={(e) => {
                      if (e.target.value === "__other") {
                        setOtherCity(true);
                        setForm({ ...form, city: "" });
                      } else set("city")(e);
                    }}
                    aria-invalid={!!errors.city}
                    className="field cursor-pointer"
                  >
                    <option value="">Select city</option>
                    {CITIES.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                    <option value="__other">Other city…</option>
                  </select>
                )}
                {fieldErr("city")}
              </div>
              <div>
                <label htmlFor="area" className="field-label">Area / landmark <span className="normal-case tracking-normal text-ink-faint">(optional)</span></label>
                <input id="area" value={form.area} onChange={set("area")} placeholder="DHA Phase 6, near…" className="field" />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="notes" className="field-label">Order notes <span className="normal-case tracking-normal text-ink-faint">(optional)</span></label>
                <textarea id="notes" rows={3} value={form.notes} onChange={set("notes")} placeholder="Best time to call, gift note…" className="field min-h-24 resize-y" />
              </div>
            </div>
          </section>

          <section aria-labelledby="payment-h">
            <h2 id="payment-h" className="flex items-center gap-3 text-2xl">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-plum font-sans text-[13px] text-white">3</span>
              Payment
            </h2>
            <div className="mt-6 space-y-3" role="radiogroup" aria-label="Payment method">
              <label className="flex cursor-pointer items-start gap-4 border border-plum bg-plum-tint p-4">
                <input type="radio" name="payment" defaultChecked className="mt-1 accent-[var(--plum)]" />
                <span>
                  <span className="flex items-center gap-2 font-medium">
                    <Icon name="cash" size={18} /> Cash on delivery
                  </span>
                  <span className="mt-1 block text-[13px] text-ink-soft">Pay the rider in cash when your parcel arrives.</span>
                </span>
              </label>
              <label className="flex cursor-not-allowed items-start gap-4 border border-line p-4 opacity-60">
                <input type="radio" name="payment" disabled className="mt-1" />
                <span>
                  <span className="font-medium">Card, JazzCash or Easypaisa</span>
                  <span className="mt-1 block text-[13px] text-ink-soft">Coming soon</span>
                </span>
              </label>
            </div>
          </section>
        </div>

        <aside className="h-fit bg-paper p-6 lg:sticky lg:top-36" aria-label="Order summary">
          <h2 className="text-2xl">Your order</h2>
          <ul className="mt-5 max-h-72 divide-y divide-line overflow-y-auto">
            {cart?.items.map((item) => (
              <li key={item.id} className="flex gap-3 py-3">
                <span className="relative h-20 w-15 shrink-0 bg-sand">
                  {item.image && <Image src={item.image} alt="" fill sizes="60px" className="object-cover" />}
                  <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[10px] text-white">{item.quantity}</span>
                </span>
                <span className="min-w-0 flex-1 text-[13px]">
                  <span className="block text-ink">{item.title}</span>
                  <span className="text-ink-soft">{[item.color, item.size].filter(Boolean).join(" / ")}</span>
                </span>
                <span className="text-[13px]">{formatPkr(item.line_total)}</span>
              </li>
            ))}
          </ul>

          <div className="mt-5 border-t border-line pt-5">
            <label htmlFor="coupon" className="field-label">Discount code</label>
            <div className="flex gap-2">
              <input id="coupon" value={couponInput} onChange={(e) => setCouponInput(e.target.value.toUpperCase())} className="field min-h-11 uppercase" placeholder="e.g. WELCOME10" />
              <button type="button" onClick={applyCoupon} className="btn btn-dark min-h-11 px-4">
                Apply
              </button>
            </div>
            {couponMsg && (
              <p role="status" className={`mt-2 text-[13px] ${coupon ? "text-success" : "text-danger"}`}>
                {couponMsg}
                {coupon && (
                  <button type="button" onClick={() => { setCoupon(null); setCouponInput(""); setCouponMsg(""); }} className="ml-2 cursor-pointer underline">
                    Remove
                  </button>
                )}
              </p>
            )}
          </div>

          <dl className="mt-5 space-y-2.5 border-t border-line pt-5 text-[14px]">
            <div className="flex justify-between">
              <dt className="text-ink-soft">Subtotal</dt>
              <dd>{formatPkr(cart?.subtotal)}</dd>
            </div>
            {coupon && (
              <div className="flex justify-between text-success">
                <dt>Discount ({coupon.code})</dt>
                <dd>−{formatPkr(quote?.discount ?? coupon.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-ink-soft">Delivery {form.city ? `to ${form.city}` : ""}</dt>
              <dd>{quote ? (Number(quote.shipping_fee) === 0 ? <span className="text-success">Free</span> : formatPkr(quote.shipping_fee)) : "—"}</dd>
            </div>
          </dl>
          <div className="mt-5 flex items-baseline justify-between border-t border-line pt-5">
            <span className="text-[15px] font-medium">Total to pay on delivery</span>
            <span className="text-xl font-medium">{formatPkr(total)}</span>
          </div>

          {error && (
            <p role="alert" className="mt-4 bg-danger-tint p-3 text-[13px] text-danger">
              {error}
            </p>
          )}
          <button type="submit" disabled={pending || !cart} className="btn btn-primary mt-6 w-full">
            {pending ? "Placing order…" : "Place COD order"}
          </button>
          <p className="mt-3 text-center text-[12px] text-ink-soft">
            By placing your order you agree to our{" "}
            <Link href="/returns" className="underline">exchange policy</Link>.
          </p>
        </aside>
      </form>
    </div>
  );
}
