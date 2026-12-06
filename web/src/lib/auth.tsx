"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, getToken, setToken } from "./client";

export type User = {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  name: string;
  phone: string;
  is_staff: boolean;
};

type AuthState = {
  user: User | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (data: {
    first_name: string;
    last_name?: string;
    email: string;
    phone?: string;
    password: string;
  }) => Promise<User>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      setReady(true);
      return;
    }
    try {
      setUser(await api<User>("/auth/me/"));
    } catch {
      setToken(null);
      setUser(null);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    refresh();
    const onLogout = () => setUser(null);
    window.addEventListener("wansi:logout", onLogout);
    return () => window.removeEventListener("wansi:logout", onLogout);
  }, [refresh]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api<{ token: string; user: User }>("/auth/login/", {
      method: "POST",
      body: { email, password },
      auth: false,
    });
    setToken(res.token);
    setUser(res.user);
    window.dispatchEvent(new Event("wansi:login"));
    return res.user;
  }, []);

  const register = useCallback<AuthState["register"]>(async (data) => {
    const res = await api<{ token: string; user: User }>("/auth/register/", {
      method: "POST",
      body: data,
      auth: false,
    });
    setToken(res.token);
    setUser(res.user);
    window.dispatchEvent(new Event("wansi:login"));
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api("/auth/logout/", { method: "POST" });
    } catch {
      /* token may already be gone */
    }
    setToken(null);
    setUser(null);
    window.dispatchEvent(new Event("wansi:logout"));
  }, []);

  const value = useMemo(
    () => ({ user, ready, login, register, logout, refresh }),
    [user, ready, login, register, logout, refresh]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
