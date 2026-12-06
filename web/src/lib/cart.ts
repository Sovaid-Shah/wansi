import { api } from "./client";

export type CartItem = {
  id: number;
  variant_id: number;
  product_slug: string;
  image: string | null;
  title: string;
  sku: string;
  size: string;
  color: string;
  price: string;
  quantity: number;
  line_total: string;
  stock: number;
};

export type Cart = {
  cart_key: string;
  items: CartItem[];
  subtotal: string;
  count: number;
};

export type OrderEvent = { status: string; note: string; created_at: string };

export type Order = {
  order_number: string;
  status: string;
  payment_method: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  address_line: string;
  city: string;
  area: string;
  subtotal: string;
  shipping_fee: string;
  discount: string;
  coupon_code: string;
  total: string;
  tracking_number: string;
  courier: string;
  created_at: string;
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
  events: OrderEvent[];
};

export const getCart = () => api<Cart>("/cart/");

export const addToCart = (variantId: number, quantity = 1) =>
  api<Cart>("/cart/", { method: "POST", body: { variant_id: variantId, quantity } });

export const updateCartItem = (itemId: number, quantity: number) =>
  api<Cart>(`/cart/items/${itemId}/`, { method: "PATCH", body: { quantity } });

export const removeCartItem = (itemId: number) =>
  api<Cart>(`/cart/items/${itemId}/`, { method: "DELETE" });

export const quoteShipping = (city: string, coupon = "") =>
  api<{ shipping_fee: string; subtotal: string; discount: string; total: string }>(
    `/shipping/quote/?city=${encodeURIComponent(city)}&coupon=${encodeURIComponent(coupon)}`
  );

export const checkCoupon = (code: string) =>
  api<{ code: string; discount: string; subtotal: string }>("/coupons/check/", {
    method: "POST",
    body: { code },
  });

export const checkout = (payload: Record<string, string>, idempotencyKey: string) =>
  api<Order>("/checkout/", {
    method: "POST",
    body: payload,
    headers: { "Idempotency-Key": idempotencyKey },
  });

export const getOrder = (orderNumber: string) => api<Order>(`/orders/${orderNumber}/`);

export const trackOrder = (orderNumber: string, phone: string) =>
  api<Order>(
    `/orders/track/?order_number=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent(phone)}`,
    { auth: false }
  );
