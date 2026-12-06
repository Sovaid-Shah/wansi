import { api, type Paginated } from "./client";

export type StaffOrderRow = {
  id: number;
  order_number: string;
  status: string;
  payment_method: string;
  customer_name: string;
  customer_phone: string;
  city: string;
  total: string;
  item_count: number | null;
  created_at: string;
};

export type StaffOrder = StaffOrderRow & {
  customer_email: string;
  account_email: string | null;
  address_line: string;
  area: string;
  subtotal: string;
  discount: string;
  coupon_code: string;
  shipping_fee: string;
  tracking_number: string;
  courier: string;
  notes: string;
  updated_at: string;
  items: {
    id: number;
    product_slug: string;
    image: string | null;
    title: string;
    sku: string;
    size: string;
    color: string;
    unit_price: string;
    quantity: number;
    line_total: string;
  }[];
  events: { status: string; note: string; created_at: string }[];
};

export type StaffVariant = {
  id: number;
  product_id: number;
  product_title: string;
  sku: string;
  size: string;
  color: string;
  color_hex: string;
  price: string;
  compare_at_price: string | null;
  stock: number;
  is_active: boolean;
};

export type StaffImage = { id: number; image: string; alt: string; sort_order: number; is_primary: boolean };

export type StaffProductRow = {
  id: number;
  title: string;
  slug: string;
  status: "draft" | "live" | "hidden";
  fabric: string;
  season: string;
  piece_count: number;
  is_featured: boolean;
  image: string | null;
  total_stock: number | null;
  min_price: string | null;
  variant_count: number;
  collections: string[];
  updated_at: string;
};

export type StaffProduct = {
  id: number;
  title: string;
  slug: string;
  status: "draft" | "live" | "hidden";
  short_description: string;
  description: string;
  fabric: string;
  piece_count: number;
  season: string;
  occasion: string;
  silhouette: string;
  seo_title: string;
  seo_description: string;
  collections: number[];
  is_featured: boolean;
  variants: StaffVariant[];
  images: StaffImage[];
  created_at: string;
  updated_at: string;
};

export type StaffCollection = {
  id: number;
  title: string;
  slug: string;
  intro: string;
  description: string;
  seo_title: string;
  seo_description: string;
  hero_image: string | null;
  is_published: boolean;
  sort_order: number;
  product_count: number;
};

export type Dashboard = {
  today: { revenue: string; orders: number };
  last_7: { revenue: string; orders: number };
  last_30: { revenue: string; orders: number };
  aov_30: string;
  to_fulfil: number;
  status_counts: Record<string, number>;
  series: { date: string; revenue: string; orders: number }[];
  low_stock: { id: number; sku: string; product_id: number; title: string; size: string; color: string; stock: number }[];
  top_products: { title: string; units: number; sales: string }[];
  recent_orders: StaffOrderRow[];
  counts: { products_live: number; products_draft: number; customers: number };
};

export type Coupon = {
  id: number;
  code: string;
  percent_off: number | null;
  amount_off: string | null;
  min_subtotal: string;
  usage_limit: number | null;
  times_used: number;
  is_active: boolean;
  starts_at: string | null;
  ends_at: string | null;
};

export type Zone = { id: number; name: string; city: string; fee: string; free_over: string | null; is_active: boolean };

export type Campaign = {
  id: number;
  title: string;
  slug: string;
  headline: string;
  support_line: string;
  cta_label: string;
  cta_href: string;
  image: string | null;
  is_active: boolean;
  sort_order: number;
};

export type CmsPage = {
  id: number;
  title: string;
  slug: string;
  body: string;
  seo_title: string;
  seo_description: string;
  is_published: boolean;
  updated_at: string;
};

export type Customer = {
  phone: string;
  name: string;
  email: string;
  city: string;
  orders: number;
  spent: string;
  last_order: string;
  registered: boolean;
};

export const staff = {
  get: <T>(path: string) => api<T>(`/staff${path}`),
  post: <T>(path: string, body?: unknown) => api<T>(`/staff${path}`, { method: "POST", body: body ?? {} }),
  patch: <T>(path: string, body: unknown) => api<T>(`/staff${path}`, { method: "PATCH", body }),
  del: <T = null>(path: string) => api<T>(`/staff${path}`, { method: "DELETE" }),
  upload: <T>(path: string, form: FormData, method = "POST") => api<T>(`/staff${path}`, { method, form }),
};

export type { Paginated };

/** Next step in the fulfilment flow for the primary action button. */
export const NEXT_STATUS: Record<string, { to: string; label: string } | undefined> = {
  placed: { to: "confirmed", label: "Confirm order" },
  confirmed: { to: "packed", label: "Mark as packed" },
  packed: { to: "shipped", label: "Mark as shipped" },
  shipped: { to: "delivered", label: "Mark as delivered" },
};
