import { Routes, Route, Navigate } from "react-router-dom";

import LoginPage from "../pages/LoginPage";
import RegisterPage from "../pages/RegisterPage";
import ForgotPasswordPage from "../pages/ForgotPasswordPage";
import ResetPasswordPage from "../pages/ResetPasswordPage";

import RequireAuth  from "../auth/RequireAuth";
import AppShell from "../layouts/AppShell";

import { appRoutes } from "./routeConfig";
import { companyRoutes,BranchRoutes } from "./companyRoutes";
import RequireCompany from "../auth/RequireCompany"

export default function AppRoutes() {
  return (
    <Routes>
      {/* ================= PUBLIC ================= */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* ================= PROTECTED ================= */}
      <Route
        element={
          <RequireAuth> 
      <RequireCompany>
        <AppShell />
      </RequireCompany>
    </RequireAuth>
        }
      >
        {/* 🔑 AUTO-REGISTER ALL APP ROUTES */}
        {appRoutes.map((r) => (
          <Route
            key={r.path}
            path={stripLeadingSlash(r.path)}
            element={r.element}
          />
        ))}

        {/* 🏢 COMPANY-SCOPED ROUTES */}
        {companyRoutes.map((r) => (
          <Route
            key={r.path}
            path={stripLeadingSlash(r.path)}
            element={r.element}
          />
        ))}
         {BranchRoutes.map((r) => (
          <Route
            key={r.path}
            path={stripLeadingSlash(r.path)}
            element={r.element}
          />
        ))}
      </Route>

      {/* ================= FALLBACK ================= */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function stripLeadingSlash(path: string) {
  return path.startsWith("/") ? path.slice(1) : path;
}
