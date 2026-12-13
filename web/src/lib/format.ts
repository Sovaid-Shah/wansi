export function formatPkr(value: string | number | null | undefined) {
  if (value == null || value === "") return "";
  const n = typeof value === "string" ? Number(value) : value;
  if (Number.isNaN(n)) return "";
  return `Rs. ${Math.round(n).toLocaleString("en-PK")}`;
}

export function formatDate(iso: string | null | undefined, withTime = false) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  });
}

export const ORDER_STATUSES = [
  "placed",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
] as const;

export const STATUS_LABEL: Record<string, string> = {
  placed: "Placed",
  confirmed: "Confirmed",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  returned: "Returned",
};

export const FREE_SHIPPING_OVER = Number(process.env.NEXT_PUBLIC_FREE_SHIPPING_OVER || 5000);

export function discountPercent(price: string | null, compare: string | null) {
  if (!price || !compare) return 0;
  const p = Number(price);
  const c = Number(compare);
  if (!c || c <= p) return 0;
  return Math.round(((c - p) / c) * 100);
}

/** Pakistani mobile: 03XXXXXXXXX or +923XXXXXXXXX */
export function isValidPkPhone(raw: string) {
  const digits = raw.replace(/\D/g, "");
  return /^03\d{9}$/.test(digits) || /^923\d{9}$/.test(digits);
}

/** Cities offered in the checkout list and the PDP delivery estimator. */
export const CITIES = [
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
