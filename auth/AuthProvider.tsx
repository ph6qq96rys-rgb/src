import React, { createContext, useCallback, useMemo, useState } from "react";
import { http } from "../api/http";
import { loadAuth, saveAuth, clearAuth, type AuthState } from "./auth.storage";

type LoginInput = { email: string; password: string };
type RegisterInput = { email: string; password: string; fullName?: string };

export type AuthContextValue = {
  user: AuthState["user"];
  isAuthenticated: boolean;

  // ✅ expected by ProtectedRoute/RequireAuth
  isLoading: boolean;

  // ✅ used by your hooks/UI
  permissions: string[];

  // ✅ expected by LoginPage/RegisterPage
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => void;

  refreshFromStorage: () => void;
};

export const AuthContext = createContext<AuthContextValue | null>(null);

function normalizeUser(u: any, fallbackEmail?: string) {
  if (!u) return null;
  const email = u.email ?? fallbackEmail ?? "";
  return {
    ...u,
    email,
    fullName: u.fullName ?? u.name ?? "",
    name: u.name ?? u.fullName ?? email,
  };
}
import { jwtDecode } from "jwt-decode";

type JwtPayload = {
  exp?: number;
  company_id?: string;
  permission?: string | string[];
  permissions?: string[]; // if you ever switch to this
  "http://schemas.microsoft.com/ws/2008/06/identity/claims/role"?: string | string[];
};

const asArray = (v: unknown): string[] =>
  Array.isArray(v) ? v.map(String) : v ? [String(v)] : [];

export function getCompanyIdFromToken(token: string): string | null {
  try {
    const p = jwtDecode<JwtPayload>(token);
    return p.company_id ?? null;
  } catch {
    return null;
  }
}

export function getRolesFromToken(token: string): string[] {
  try {
    const p = jwtDecode<JwtPayload>(token);
    return asArray(p["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"]);
  } catch {
    return [];
  }
}

export function getPermissionsFromToken(token: string): string[] {
  try {
    const p = jwtDecode<JwtPayload>(token);

    // support either style:
    // 1) permission: "inventory.view" (single) OR permission: ["a","b"]
    // 2) permissions: ["a","b"]
    const perms =
      (Array.isArray(p.permissions) ? p.permissions : null) ??
      asArray(p.permission);

    // normalize + dedupe
    return Array.from(new Set(perms.map(x => x.trim()).filter(Boolean)));
  } catch {
    return [];
  }
}

export function getExpiresAtIsoFromToken(token: string): string | null {
  try {
    const p = jwtDecode<JwtPayload>(token);
    if (!p.exp) return null;
    return new Date(p.exp * 1000).toISOString();
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<AuthState | null>(() => loadAuth());
  const [isLoading, setIsLoading] = useState(false);

  const isAuthenticated = !!auth?.accessToken;
  const permissions = useMemo(() => auth?.permissions ?? [], [auth?.permissions]);

  const refreshFromStorage = useCallback(() => {
    setAuth(loadAuth());
  }, []);

  const login = useCallback(async ({ email, password }: LoginInput) => {
  setIsLoading(true);
  try {
    const res = (await http.post("/auth/login", { email, password }))?.data;

    const accessToken: string | undefined = res.token?.accessToken ?? res.token?.token;
    const refreshToken: string | undefined = res.token?.refreshToken;

    if (!accessToken) throw new Error("Login succeeded but no accessToken was returned.");

    const perms = getPermissionsFromToken(accessToken);
    const companyId = getCompanyIdFromToken(accessToken);
    const expiresAt = res.token?.expiresAt ?? res.token?.expiresAtUtc ?? getExpiresAtIsoFromToken(accessToken);

    const next: AuthState = {
      user: normalizeUser(res.token?.user, email),
      accessToken,
      refreshToken: refreshToken ?? null,
      expiresAt: expiresAt ?? null,
      permissions: perms,
      companyId,                 // ✅ from JWT
      branchId: null,            // set from token too if you add claim later
    };

    saveAuth(next);
    setAuth(next);
  } finally {
    setIsLoading(false);
  }
}, []);

  const register = useCallback(async ({ email, password, fullName }: RegisterInput) => {
    setIsLoading(true);
    try {
      // If your backend returns tokens on register, we can auto-login.
      const res = await http.post("/auth/register", { email, password, fullName });

      const accessToken: string | undefined = res.data?.accessToken ?? res.data?.token;
      const refreshToken: string | undefined = res.data?.refreshToken;
      const expiresAt: string | undefined = res.data?.expiresAt ?? res.data?.expiresAtUtc;

      // If register returns tokens => save and auth user
      if (accessToken) {
        const perms = getPermissionsFromToken(accessToken);
        const current = loadAuth();

        const next: AuthState = {
          user: normalizeUser(res.data?.user, email) ?? {
            id: res.data?.userId ?? res.data?.id ?? "",
            email,
            fullName: fullName ?? "",
            name: fullName ?? email,
          },
          accessToken,
          refreshToken: refreshToken ?? null,
          expiresAt: expiresAt ?? null,
          permissions: perms,
          companyId: current?.companyId ?? null,
          branchId: current?.branchId ?? null,
        };

        saveAuth(next);
        setAuth(next);
      } else {
        // Otherwise, just succeed; user will login manually
        // (No state change)
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    clearAuth();
    setAuth(null);
  }, []);

  const value: AuthContextValue = useMemo(
    () => ({
      user: auth?.user ?? null,
      isAuthenticated,
      isLoading,
      permissions,
      login,
      register,
      logout,
      refreshFromStorage,
    }),
    [auth?.user, isAuthenticated, isLoading, permissions, login, register, logout, refreshFromStorage]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
