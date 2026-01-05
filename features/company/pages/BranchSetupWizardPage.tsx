import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppContext } from "../../../app/AppContext";
import { branchesApi, type BranchDto } from "../api/branchesApi";
import { useAppScope } from "../../../app/useAppScope";

export default function BranchSetupWizardPage() {
  const nav = useNavigate();
  const { companyId, branchId } = useAppScope();
  const {setBranchId}=useAppContext();

  const [branches, setBranches] = useState<BranchDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<"select" | "create">("select");

  const [selected, setSelected] = useState(branchId ?? "");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    if (!companyId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await branchesApi.list(companyId);
      setBranches(data);

      if (data.length === 0) setMode("create");

      // if persisted selection no longer exists, clear it
      if (branchId && !data.some(b => b.id === branchId)) {
        setBranchId(null);
        setSelected("");
      } else if (branchId) {
        setSelected(branchId);
      }
    } catch (e: any) {
      setError(e?.message ?? "Failed to load branches.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [companyId]);

  const selectedBranch = useMemo(
    () => branches.find(b => b.id === selected) ?? null,
    [branches, selected]
  );

 async function onCreate() {
  if (!companyId) return;

  const n = name.trim();
  const c = code.trim();

  if (!n) { setError("Branch name is required."); return; }

  setBusy(true);
  setError(null);

  try {
    const created = await branchesApi.create(companyId, { name: n, code: c || null });

    // update scope
    setBranchId(created.id);

    // ✅ navigate with real ids (NOT placeholders)
    nav(`/companies/${companyId}/branches/${created.id}/setup`, { replace: true });

  } catch (e: any) {
    setError(e?.response?.data?.message ?? e?.message ?? "Failed to create branch.");
  } finally {
    setBusy(false);
  }
}


  function onContinue() {
    if (!selected) { setError("Select a branch to continue."); return; }
    setBranchId(selected);
    nav("/setup/store-location", { replace: true });
  }

  if (!companyId) return <div style={{ padding: 16 }}>Missing companyId.</div>;

  return (
    <div className="hna-page">
      <div className="hna-page-header">
        <div>
          <h1>Branch Setup</h1>
          <p>Select or create a Branch before assigning Stores & Stock Locations.</p>
        </div>
      </div>

      {error && <div className="hna-alert hna-alert-error" style={{ marginBottom: 12 }}>{error}</div>}

      <div className="hna-card">
        <div style={{ display: "flex", gap: 10, marginBottom: 12 }}>
          <button className={`hna-btn ${mode === "select" ? "hna-btn-primary" : ""}`} onClick={() => setMode("select")} disabled={branches.length === 0}>
            Select
          </button>
          <button className={`hna-btn ${mode === "create" ? "hna-btn-primary" : ""}`} onClick={() => setMode("create")}>
            Create
          </button>
          <div style={{ flex: 1 }} />
          <button className="hna-btn" onClick={load} disabled={loading}>Refresh</button>
        </div>

        {loading ? (
          <div>Loading…</div>
        ) : mode === "select" ? (
          <>
            <label style={{ display: "grid", gap: 6, maxWidth: 520 }}>
              <span style={{ fontSize: 12, opacity: 0.75 }}>Branch</span>
              <select className="hna-input" value={selected} onChange={(e) => setSelected(e.target.value)}>
                <option value="">Select branch…</option>
                {branches.map(b => (
                  <option key={b.id} value={b.id}>
                    {b.name}{b.code ? ` (${b.code})` : ""}
                  </option>
                ))}
              </select>
            </label>

            <div style={{ marginTop: 10, fontSize: 12, opacity: 0.8 }}>
              Selected: {selectedBranch ? selectedBranch.name : "—"}
            </div>

            <div style={{ marginTop: 14 }}>
              <button className="hna-btn hna-btn-primary" onClick={onContinue} disabled={!selected}>
                Continue
              </button>
            </div>
          </>
        ) : (
          <>
            <div style={{ fontWeight: 800, marginBottom: 10 }}>Create Branch</div>

            <div style={{ display: "grid", gap: 10, maxWidth: 520 }}>
              <input className="hna-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Branch name" />
              <input className="hna-input" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Code (optional)" />
              <button className="hna-btn hna-btn-primary" onClick={onCreate} disabled={busy}>
                {busy ? "Creating…" : "Create & Continue"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
