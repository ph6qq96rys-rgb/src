import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { useAuth } from "../auth/useAuth";

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const nav = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const redirectTo = useMemo(
    () => (location.state as any)?.from?.pathname || "/dashboard",
    [location.state]
  );

  // ✅ Navigate only after auth flips to true
  useEffect(() => {
    console.log("LoginPage useEffect fired: isAuthenticated =", isAuthenticated, "redirectTo =", redirectTo);
    if (isAuthenticated) {
      nav(redirectTo, { replace: true });
    }
  }, [isAuthenticated, nav, redirectTo]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);

    try {
      await login({ email, password });
    } catch (err: any) {
      setError(err?.response?.data?.message ?? err?.message ?? "Login failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ maxWidth: 420, margin: "64px auto" }}>
      <h2>Sign in</h2>

      <form onSubmit={onSubmit} style={{ display: "grid", gap: 10 }}>
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          type="email"
          required
        />
        <input
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          type="password"
          required
        />

        {error && <div style={{ color: "crimson" }}>{error}</div>}

        <button disabled={busy}>{busy ? "Signing in..." : "Login"}</button>
      </form>

      <div style={{ marginTop: 12 }}>
        <Link to="/register">Create account</Link>
      </div>
    </div>
  );
}
