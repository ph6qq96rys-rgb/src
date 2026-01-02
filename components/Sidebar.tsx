import { useMemo } from "react";
import { NavLink } from "react-router-dom";
import type { ReactNode } from "react";
import { appRoutes } from "../routes/routeConfig";
import type { AppRoute } from "../routes/routeConfig";
import { usePermissions } from "../auth/useHasPermission";

type SidebarProps = {
  open: boolean;
  onClose: () => void;
};

type NavRow = {
  id: string;
  section: string;
  path: string;
  label: string;
  icon?: ReactNode;
};

function normalizePath(path: string) {
  if (!path) return "/";
  return path.startsWith("/") ? path : `/${path}`;
}

function canSee(userPerms: string[], required?: string[]) {
  if (!required || required.length === 0) return true;
  return required.some((p) => userPerms.includes(p));
}

export default function Sidebar({ open, onClose }: SidebarProps) {
  const perms = usePermissions();

  const groups = useMemo(() => {
    // 1️⃣ Build sidebar rows ONLY from appRoutes.nav === true
    const rows: NavRow[] = appRoutes
      .filter((r) => r.nav === true)
      .filter((r) => canSee(perms, r.permissions))
      .map((r: AppRoute) => {
        const section = r.section ?? "General";
        const path = normalizePath(r.path);

        return {
          id: `${section}::${path}`, // ✅ stable, unique key
          section,
          path,
          label: r.label,
          icon: r.icon,
        };
      });

    // 2️⃣ De-duplicate by path (extra safety)
    const seen = new Set<string>();
    const deduped = rows.filter((r) => {
      if (seen.has(r.path)) return false;
      seen.add(r.path);
      return true;
    });

    // 3️⃣ Group by section (preserve order)
    const map = new Map<string, NavRow[]>();
    for (const row of deduped) {
      if (!map.has(row.section)) map.set(row.section, []);
      map.get(row.section)!.push(row);
    }

    return Array.from(map.entries()).map(([section, items]) => ({
      section,
      items,
    }));
  }, [perms]);

  return (
    <>
      {open && <div className="hna-sidebar-overlay" onClick={onClose} />}

      <aside className={`hna-sidebar-inner ${open ? "is-open" : ""}`}>
        {/* Brand */}
        <div className="hna-brand">
          <div className="hna-brand-title">HotelNova</div>

          <button
            className="hna-sidebar-close"
            onClick={onClose}
            aria-label="Close sidebar"
            type="button"
          >
            ✕
          </button>
        </div>

        {/* Navigation */}
        <nav className="hna-nav" aria-label="Sidebar navigation">
          {groups.map((group) => (
            <div key={group.section} className="hna-nav-group">
              <div className="hna-nav-group-title">{group.section}</div>

              {group.items.map((item) => (
                <NavLink
                  key={item.id}              // ✅ no duplicate keys ever
                  to={item.path}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `hna-nav-item ${isActive ? "active" : ""}`
                  }
                  end={item.path === "/" || item.path === "/dashboard"}
                >
                  {item.icon && (
                    <span className="hna-nav-icon">{item.icon}</span>
                  )}
                  <span className="hna-nav-label">{item.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
