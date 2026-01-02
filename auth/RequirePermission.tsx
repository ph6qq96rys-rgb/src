import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { usePermissions } from "./useHasPermission";

type Props = { permission: string; children: ReactNode };

export default function RequirePermission({ permission, children }: Props) {
  const perms = usePermissions();
  const loc = useLocation();

  // ✅ DEV MODE: if you want EVERYTHING visible for now:
  const devAllAccess = true; // set to false later

  if (devAllAccess) return <>{children}</>;

  const ok = perms.includes(permission);
  if (!ok) return <Navigate to="/forbidden" replace state={{ from: loc.pathname }} />;

  return <>{children}</>;
}
