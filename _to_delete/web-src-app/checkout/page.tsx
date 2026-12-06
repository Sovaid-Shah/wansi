"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { checkout } from "@/lib/cart";

export default function CheckoutPage() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError("");
    const fd = new FormData(e.currentTarget);
    try {
      const order = await checkout(
        {
          customer_name: String(fd.get("customer_name") || ""),
          customer_phone: String(fd.get("customer_phone") || ""),
          customer_email: String(fd.get("customer_email") || ""),
          address_line: String(fd.get("address_line") || ""),
          city: String(fd.get("city") || ""),
          area: String(fd.get("area") || ""),
          payment_method: "cod",
        },
        crypto.randomUUID()
      );
      router.push(`/order/${order.order_number}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed");
      setPending(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <h1 className="text-3xl">Checkout</h1>
      <p className="mt-2 text-sm text-[var(--color-secondary)]">
        Cash on delivery. We confirm by phone/WhatsApp when needed.
      </p>
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        {(
          [
            ["customer_name", "Full name", "text"],
            ["customer_phone", "Phone", "tel"],
            ["customer_email", "Email (optional)", "email"],
            ["address_line", "Address", "text"],
            ["city", "City", "text"],
            ["area", "Area", "text"],
          ] as const
        ).map(([name, label, type]) => (
          <label key={name} className="block text-sm">
            <span className="mb-1 block">{label}</span>
            <input
              name={name}
              type={type}
              required={name !== "customer_email" && name !== "area"}
              inputMode={name === "customer_phone" ? "tel" : undefined}
              className="w-full border border-[var(--color-border)] bg-white px-3 py-3"
            />
          </label>
        ))}
        {error && (
          <p className="text-sm text-[var(--color-destructive,#dc2626)]" role="alert">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="w-full cursor-pointer bg-[var(--color-accent)] py-3 text-sm font-medium text-white disabled:opacity-50"
        >
          {pending ? "Placing order…" : "Place COD order"}
        </button>
      </form>
    </div>
  );
}
