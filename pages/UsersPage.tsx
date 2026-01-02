import { useEffect, useMemo, useState } from "react";
import type { CreateUserRequest, UpdateUserRequest, UserDto } from "../api/identity/identityTypes";
import { createUser, deactivateUser, getUserById, getUsers, resetUserPassword, updateUser } from "../api/identity/usersApi";

type PageState =
  | { status: "loading" }
  | { status: "loaded"; items: UserDto[]; totalCount: number; pageNumber: number; pageSize: number }
  | { status: "error"; message: string };

function Modal({
  title,
  open,
  onClose,
  children,
}: {
  title: string;
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", display: "grid", placeItems: "center", padding: 16, zIndex: 50 }}>
      <div className="hna-card" style={{ width: "min(980px, 100%)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 12 }}>
          <div style={{ fontWeight: 900 }}>{title}</div>
          <button className="hna-btn" onClick={onClose} type="button">Close</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label style={{ display: "grid", gap: 6 }}>
      <span style={{ fontSize: 12, opacity: 0.75 }}>{label}</span>
      {children}
    </label>
  );
}

export default function UsersPage() {
  const [page, setPage] = useState<PageState>({ status: "loading" });

  // server query state
  const [pageNumber, setPageNumber] = useState(1); // 1-based (common). If your API is 0-based, change default to 0.
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState("");

  // modals
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [createForm, setCreateForm] = useState<CreateUserRequest>({
    firstName: "",
    lastName: "",
    userName: "",
    email: "",
    password: "",
    branchId: undefined,
    storeId: undefined,
  });

  const [editForm, setEditForm] = useState<UpdateUserRequest>({
    firstName: "",
    lastName: "",
    userName: "",
    email: "",
    isActive: true,
    branchId: undefined,
    storeId: undefined,
  });

  const [resetPwd, setResetPwd] = useState("");

  async function load() {
    try {
      setPage({ status: "loading" });
      const res = await getUsers({
        pageNumber,
        pageSize,
        search: search.trim() || undefined,
      });

      setPage({
        status: "loaded",
        items: res.items ?? [],
        totalCount: res.totalCount ?? 0,
        pageNumber: res.pageNumber ?? pageNumber,
        pageSize: res.pageSize ?? pageSize,
      });
    } catch (err: any) {
      setPage({ status: "error", message: err?.message ?? "Failed to load users." });
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageNumber, pageSize]);

  async function onSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPageNumber(1);
    await load();
  }

  const totalPages = useMemo(() => {
    if (page.status !== "loaded") return 1;
    return Math.max(1, Math.ceil(page.totalCount / page.pageSize));
  }, [page]);

  async function openEdit(id: string) {
    setSelectedId(id);
    setEditOpen(true);
    try {
      const u = await getUserById(id);
      setEditForm({
        firstName: u.firstName ?? "",
        lastName: u.lastName ?? "",
        userName: u.userName ?? "",
        email: u.email ?? "",
        isActive: u.isActive ?? true,
        branchId: u.branchId,
        storeId: u.storeId,
      });
    } catch {
      // keep modal open
    }
  }

  async function onCreate() {
    await createUser(createForm);
    setCreateOpen(false);
    setCreateForm({ firstName: "", lastName: "", userName: "", email: "", password: "", branchId: undefined, storeId: undefined });
    await load();
  }

  async function onUpdate() {
    if (!selectedId) return;
    await updateUser(selectedId, editForm);
    setEditOpen(false);
    setSelectedId(null);
    await load();
  }

  async function onDeactivate(id: string) {
    if (!confirm("Deactivate this user?")) return;
    await deactivateUser(id);
    await load();
  }

  async function onResetPassword(id: string) {
    const pwd = resetPwd.trim();
    if (!pwd) { alert("Enter a new password."); return; }
    if (!confirm("Reset password for this user?")) return;
    await resetUserPassword(id, { newPassword: pwd });
    setResetPwd("");
    alert("Password reset request sent.");
  }

  if (page.status === "loading") {
    return <div className="hna-page"><h1>Users</h1><p>Loading...</p></div>;
  }

  if (page.status === "error") {
    return (
      <div className="hna-page">
        <h1>Users</h1>
        <div className="hna-alert hna-alert-error">
          <div className="hna-alert-title">Couldn’t load users</div>
          <div className="hna-alert-body">{page.message}</div>
          <button className="hna-btn" onClick={load} type="button">Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div className="hna-page">
      <div className="hna-page-header">
        <div>
          <h1>Users</h1>
          <p>Manage accounts, roles, and access</p>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <form onSubmit={onSearchSubmit} style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name / username / email..."
              style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid rgba(255,255,255,.14)", background: "transparent" }}
            />
            <button className="hna-btn" type="submit">Search</button>
          </form>

          <button className="hna-btn hna-btn-primary" onClick={() => setCreateOpen(true)} type="button">
            + New User
          </button>
        </div>
      </div>

      <div className="hna-card" style={{ padding: 0, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ textAlign: "left", fontSize: 12, opacity: 0.8 }}>
              <th style={{ padding: 12, borderBottom: "1px solid rgba(255,255,255,.10)" }}>User</th>
              <th style={{ padding: 12, borderBottom: "1px solid rgba(255,255,255,.10)" }}>Email</th>
              <th style={{ padding: 12, borderBottom: "1px solid rgba(255,255,255,.10)" }}>Roles</th>
              <th style={{ padding: 12, borderBottom: "1px solid rgba(255,255,255,.10)" }}>Branch / Store</th>
              <th style={{ padding: 12, borderBottom: "1px solid rgba(255,255,255,.10)" }}>Status</th>
              <th style={{ padding: 12, borderBottom: "1px solid rgba(255,255,255,.10)" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {page.items.map(u => (
              <tr key={u.id}>
                <td style={{ padding: 12, borderBottom: "1px solid rgba(255,255,255,.06)" }}>
                  <div style={{ fontWeight: 800 }}>
                            {(u.fullName ?? `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim()) || u.userName || "-"}
                          </div>

                  <div style={{ fontSize: 12, opacity: 0.75 }}>{u.userName ?? ""}</div>
                  <div style={{ fontSize: 12, opacity: 0.65 }}>{u.id}</div>
                </td>
                <td style={{ padding: 12, borderBottom: "1px solid rgba(255,255,255,.06)" }}>{u.email ?? "-"}</td>
                <td style={{ padding: 12, borderBottom: "1px solid rgba(255,255,255,.06)" }}>
                  {u.roles?.length ? u.roles.join(", ") : "—"}
                </td>
                <td style={{ padding: 12, borderBottom: "1px solid rgba(255,255,255,.06)" }}>
                  {(u.branchId ?? "—")} / {(u.storeId ?? "—")}
                </td>
                <td style={{ padding: 12, borderBottom: "1px solid rgba(255,255,255,.06)" }}>
                  <span style={{ display: "inline-flex", padding: "4px 10px", borderRadius: 999, border: "1px solid rgba(255,255,255,.14)", opacity: 0.9 }}>
                    {u.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
                <td style={{ padding: 12, borderBottom: "1px solid rgba(255,255,255,.06)" }}>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button className="hna-btn" onClick={() => openEdit(u.id)} type="button">Edit</button>
                    <button className="hna-btn" onClick={() => onDeactivate(u.id)} type="button">Deactivate</button>
                    <button className="hna-btn" onClick={() => onResetPassword(u.id)} type="button">Reset Password</button>
                  </div>
                </td>
              </tr>
            ))}
            {page.items.length === 0 && (
              <tr><td colSpan={6} style={{ padding: 18, opacity: 0.8 }}>No users found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginTop: 12, flexWrap: "wrap" }}>
        <div style={{ opacity: 0.8, fontSize: 12 }}>
          Total: <b>{page.totalCount}</b> • Page <b>{page.pageNumber}</b> of <b>{totalPages}</b>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <select
            value={pageSize}
            onChange={(e) => { setPageSize(Number(e.target.value)); setPageNumber(1); }}
            style={{ padding: "8px 10px", borderRadius: 10, border: "1px solid rgba(255,255,255,.14)", background: "transparent" }}
          >
            {[10, 20, 50, 100].map(s => <option key={s} value={s}>{s}/page</option>)}
          </select>

          <button className="hna-btn" disabled={pageNumber <= 1} onClick={() => setPageNumber(p => Math.max(1, p - 1))} type="button">
            Prev
          </button>
          <button className="hna-btn" disabled={pageNumber >= totalPages} onClick={() => setPageNumber(p => p + 1)} type="button">
            Next
          </button>
        </div>
      </div>

      <Modal title="Create User" open={createOpen} onClose={() => setCreateOpen(false)}>
        <div style={{ display: "grid", gap: 12 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0,1fr))", gap: 12 }}>
            <Field label="First name"><input value={createForm.firstName ?? ""} onChange={e => setCreateForm(p => ({ ...p, firstName: e.target.value }))} /></Field>
            <Field label="Last name"><input value={createForm.lastName ?? ""} onChange={e => setCreateForm(p => ({ ...p, lastName: e.target.value }))} /></Field>
            <Field label="Username"><input value={createForm.userName} onChange={e => setCreateForm(p => ({ ...p, userName: e.target.value }))} /></Field>
            <Field label="Email"><input value={createForm.email} onChange={e => setCreateForm(p => ({ ...p, email: e.target.value }))} /></Field>
            <Field label="Branch ID"><input inputMode="numeric" value={createForm.branchId ?? ""} onChange={e => setCreateForm(p => ({ ...p, branchId: e.target.value === "" ? undefined : Number(e.target.value) }))} /></Field>
            <Field label="Store ID"><input inputMode="numeric" value={createForm.storeId ?? ""} onChange={e => setCreateForm(p => ({ ...p, storeId: e.target.value === "" ? undefined : Number(e.target.value) }))} /></Field>
            <Field label="Temporary Password"><input type="password" value={createForm.password} onChange={e => setCreateForm(p => ({ ...p, password: e.target.value }))} /></Field>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button className="hna-btn" onClick={() => setCreateOpen(false)} type="button">Cancel</button>
            <button className="hna-btn hna-btn-primary" onClick={onCreate} type="button">Create</button>
          </div>
        </div>
      </Modal>

      <Modal title="Edit User" open={editOpen} onClose={() => setEditOpen(false)}>
        <div style={{ display: "grid", gap: 12 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0,1fr))", gap: 12 }}>
            <Field label="First name"><input value={editForm.firstName ?? ""} onChange={e => setEditForm(p => ({ ...p, firstName: e.target.value }))} /></Field>
            <Field label="Last name"><input value={editForm.lastName ?? ""} onChange={e => setEditForm(p => ({ ...p, lastName: e.target.value }))} /></Field>
            <Field label="Username"><input value={editForm.userName ?? ""} onChange={e => setEditForm(p => ({ ...p, userName: e.target.value }))} /></Field>
            <Field label="Email"><input value={editForm.email ?? ""} onChange={e => setEditForm(p => ({ ...p, email: e.target.value }))} /></Field>
            <Field label="Branch ID"><input inputMode="numeric" value={editForm.branchId ?? ""} onChange={e => setEditForm(p => ({ ...p, branchId: e.target.value === "" ? undefined : Number(e.target.value) }))} /></Field>
            <Field label="Store ID"><input inputMode="numeric" value={editForm.storeId ?? ""} onChange={e => setEditForm(p => ({ ...p, storeId: e.target.value === "" ? undefined : Number(e.target.value) }))} /></Field>
            <Field label="Active">
              <select value={(editForm.isActive ?? true) ? "true" : "false"} onChange={e => setEditForm(p => ({ ...p, isActive: e.target.value === "true" }))}>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </Field>
          </div>

          <div className="hna-card" style={{ padding: 12 }}>
            <div style={{ fontWeight: 900, marginBottom: 8 }}>Reset Password (quick)</div>
            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <input
                type="password"
                value={resetPwd}
                onChange={e => setResetPwd(e.target.value)}
                placeholder="New password..."
                style={{ flex: "1 1 260px" }}
              />
              <button className="hna-btn" onClick={() => selectedId && onResetPassword(selectedId)} type="button">
                Send Reset
              </button>
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button className="hna-btn" onClick={() => setEditOpen(false)} type="button">Cancel</button>
            <button className="hna-btn hna-btn-primary" onClick={onUpdate} type="button">Save</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
