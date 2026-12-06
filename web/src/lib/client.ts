/**
 * Browser-side API client. All calls go through the Next.js rewrite at /api/v1,
 * so cookies (cart) and the auth token work on the same origin.
 */
export const CLIENT_API = "/api/v1";
const TOKEN_KEY = "wansi_token";

export class ApiError extends Error {
  status: number;
  fields: Record<string, unknown>;
  constructor(message: string, status: number, fields: Record<string, unknown> = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable */
  }
}

type Options = {
  method?: string;
  body?: unknown;
  form?: FormData;
  headers?: Record<string, string>;
  auth?: boolean;
};

export async function api<T = unknown>(path: string, opts: Options = {}): Promise<T> {
  const { method = "GET", body, form, headers = {}, auth = true } = opts;
  const send = async (withToken: boolean) => {
    const h: Record<string, string> = { Accept: "application/json", ...headers };
    const token = withToken ? getToken() : null;
    if (token) h.Authorization = `Token ${token}`;
    if (body !== undefined && !form) h["Content-Type"] = "application/json";
    return fetch(`${CLIENT_API}${path}`, {
      method,
      credentials: "include",
      headers: h,
      body: form ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });
  };
  let res = await send(auth);
  if (res.status === 401 && auth && getToken()) {
    // Stale token: drop it and retry anonymously so public flows (cart) keep working.
    setToken(null);
    if (typeof window !== "undefined") window.dispatchEvent(new Event("wansi:logout"));
    res = await send(false);
  }
  if (res.status === 204) return null as T;
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    const err = (data as { error?: { message?: string; fields?: Record<string, unknown> } })?.error;
    throw new ApiError(err?.message || `Request failed (${res.status})`, res.status, err?.fields || {});
  }
  return data as T;
}

export type Paginated<T> = { count: number; next: string | null; previous: string | null; results: T[] };
