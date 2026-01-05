import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppContext } from "../../../app/AppContext";
import { storesApi, type StoreDto } from "../api/storesApi";
import { stockLocationsApi, type StockLocationDto } from "../api/stockLocationsApi";
export default function StoreLocationSetupPage() {
  const nav = useNavigate();
  const { companyId, branchId, storeId, stockLocationId, setStoreId, setStockLocationId } = useAppContext();

  const [stores, setStores] = useState<StoreDto[]>([]);
  const [locs, setLocs] = useState<StockLocationDto[]>([]);
  const [loading, setLoading] = useState(true);

  const [storeName, setStoreName] = useState("");
  const [storeCode, setStoreCode] = useState("");
  const [locName, setLocName] = useState("");
  const [locCode, setLocCode] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    if (!companyId || !branchId) return;
    setLoading(true);
    setError(null);
    try {
      const [s, l] = await Promise.all([
        storesApi.list(companyId, branchId),
        stockLocationsApi.list(companyId, branchId),
      ]);
      setStores(s);
      setLocs(l);

      if (storeId && !s.some(x => x.id === storeId)) setStoreId(null);
      if (stockLocationId && !l.some(x => x.id === stockLocationId)) setStockLocationId(null);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load store/location.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [companyId, branchId]);

  const canContinue = !!storeId && !!stockLocationId;

  async function createStore() {
    if (!companyId || !branchId) return;
    const name = storeName.trim();
    const code = storeCode.trim();

    if (!name) { setError("Store name is required."); return; }

    setBusy(true);
    setError(null);
    try {
      const created = await storesApi.create(companyId, branchId, { name, code: code || null });
      setStoreId(created.id);
      await load();
    } catch (e: any) {
      setError(e?.response?.data?.message ?? e?.message ?? "Failed to create store.");
    } finally {
      setBusy(false);
    }
  }

  async function createLocation() {
    if (!companyId || !branchId) return;
    const name = locName.trim();
    const code = locCode.trim();

    if (!name) { setError("Stock location name is required."); return; }

    setBusy(true);
    setError(null);
    try {
      const created = await stockLocationsApi.create(companyId, branchId, { name, code: code || null });
      setStockLocationId(created.id);
      await load();
    } catch (e: any) {
      setError(e?.response?.data?.message ?? e?.message ?? "Failed to create stock location.");
    } finally {
      setBusy(false);
    }
  }

  function continueNext() {
    if (!canContinue) { setError("Select both Store and Stock Location to continue."); return; }
    nav("/dashboard", { replace: true });
  }

  if (!companyId) return <div style={{ padding: 16 }}>Missing companyId.</div>;
  if (!branchId) return <div style={{ padding: 16 }}>Branch not selected. Go back to Branch setup.</div>;

  return (
    <div className="hna-page">
      <div className="hna-page-header">
        <div>
          <h1>Store & Stock Location</h1>
          <p>Create or select a Store and its Stock Location for this Branch.</p>
        </div>
      </div>

      {error && <div className="hna-alert hna-alert-error" style={{ marginBottom: 12 }}>{error}</div>}

      <div className="hna-grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div className="hna-card">
          <div style={{ fontWeight: 800, marginBottom: 10 }}>Store</div>

          {loading ? (
            <div>Loading…</div>
          ) : (
            <>
              <select className="hna-input" value={storeId ?? ""} onChange={(e) => setStoreId(e.target.value || null)}>
                <option value="">Select store…</option>
                {stores.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name}{s.code ? ` (${s.code})` : ""}
                  </option>
                ))}
              </select>

              <div style={{ marginTop: 12, display: "grid", gap: 8 }}>
                <input className="hna-input" value={storeName} onChange={(e) => setStoreName(e.target.value)} placeholder="New store name" />
                <input className="hna-input" value={storeCode} onChange={(e) => setStoreCode(e.target.value)} placeholder="Code (optional)" />
                <button className="hna-btn" onClick={createStore} disabled={busy}>
                  {busy ? "Creating…" : "Create Store"}
                </button>
              </div>
            </>
          )}
        </div>

        <div className="hna-card">
          <div style={{ fontWeight: 800, marginBottom: 10 }}>Stock Location</div>

          {loading ? (
            <div>Loading…</div>
          ) : (
            <>
              <select className="hna-input" value={stockLocationId ?? ""} onChange={(e) => setStockLocationId(e.target.value || null)}>
                <option value="">Select stock location…</option>
                {locs.map(l => (
                  <option key={l.id} value={l.id}>
                    {l.name}{l.code ? ` (${l.code})` : ""}
                  </option>
                ))}
              </select>

              <div style={{ marginTop: 12, display: "grid", gap: 8 }}>
                <input className="hna-input" value={locName} onChange={(e) => setLocName(e.target.value)} placeholder="New location name" />
                <input className="hna-input" value={locCode} onChange={(e) => setLocCode(e.target.value)} placeholder="Code (optional)" />
                <button className="hna-btn" onClick={createLocation} disabled={busy}>
                  {busy ? "Creating…" : "Create Location"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div style={{ marginTop: 14, display: "flex", gap: 10 }}>
        <button className="hna-btn" onClick={load} disabled={loading}>Refresh</button>
        <button className="hna-btn hna-btn-primary" onClick={continueNext} disabled={!canContinue}>
          Continue
        </button>
      </div>
    </div>
  );
}
