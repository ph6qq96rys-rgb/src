import axios, { AxiosError } from "axios";
import type { InternalAxiosRequestConfig } from "axios";
import { loadAuth, saveAuth, clearAuth } from "../auth/auth.storage";

const base = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") || "http://localhost:5009";
export const API_BASE = `${base}/api`;

export const http = axios.create({
  baseURL: API_BASE,
  headers: { "Content-Type": "application/json" },
  withCredentials: false,
});

// ---------- helpers ----------
function isAuthEndpoint(url?: string) {
  if (!url) return false;
  return (
    url.includes("/auth/login") ||
    url.includes("/auth/register") ||
    url.includes("/auth/refresh")
  );
}

let refreshingPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (!refreshingPromise) {
    refreshingPromise = (async () => {
      const auth = loadAuth();
      try {
        // If refresh token is in body:
        const res = await http.post("/auth/refresh", { refreshToken: auth?.refreshToken });

        // If refresh uses HttpOnly cookie, instead:
        // const res = await http.post("/auth/refresh", {});

        const accessToken: string | undefined = res.data?.accessToken??res.data?.token;
        const refreshToken: string | undefined = res.data?.refreshToken;
        const expiresAt: string | undefined = res.data?.expiresAt;

        if (!accessToken) return null;

        saveAuth({
          user: auth?.user ?? null,
          accessToken,
          refreshToken: refreshToken??auth?.refreshToken ?? null,
          expiresAt: expiresAt??auth?.expiresAt ?? null,
        });

        return accessToken;
      } catch {
        clearAuth();
        return null;
      } finally {
        refreshingPromise = null;
      }
    })();
  }

  return refreshingPromise;
}

// ---------- request interceptor (GLOBAL) ----------
http.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (isAuthEndpoint(config.url)) return config;

    const auth = loadAuth();
    const token = auth?.accessToken;

    if (token) {
      config.headers = config.headers ?? {};
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// ---------- response interceptor (401 refresh + retry once) ----------
http.interceptors.response.use(
  (res) => res,
  async (err: AxiosError) => {
    const status = err.response?.status;
    const original = err.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;

    if (!original) return Promise.reject(err);

    // Don't refresh for auth endpoints
    if (status === 401 && !original._retry && !isAuthEndpoint(original.url)) {
      
      original._retry = true;

      const nextToken = await refreshAccessToken();
      if (!nextToken) return Promise.reject(err);

      original.headers = original.headers ?? {};
      original.headers.Authorization = `Bearer ${nextToken}`;

      return http.request(original);
    }

    return Promise.reject(err);
  }
);
