import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { stockTransfersApi } from "../api/stockTransfersApi";
import { useAppScope } from "../../../../app/useAppScope";
import { DocHeader, Card, InfoGrid, Info } from "../../../../shared/ui/DocUI";
import LocationSelect from "../components/LocationSelect";

function classNames(...xs: Array<string | false | null | undefined>) {
  return xs.filter(Boolean).join(" ");
}

export default function StockTransferCreatePage() {
  const nav = useNavigate();
  const { companyId } = useAppScope();

  const [fromLocationId, setFromLocationId] = useState<string | null>(null);
  const [toLocationId, setToLocationId] = useState<string | null>(null);
  const [transferDate, setTransferDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reference, setReference] = useState("");

  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [touched, setTouched] = useState<{ from?: boolean; to?: boolean; date?: boolean }>({});

  const fieldErrors = useMemo(() => {
    const e: { from?: string; to?: string; date?: string; general?: string } = {};

    if (!companyId) e.general = "Select a company to continue.";
    if (!fromLocationId) e.from = "From location is required.";
    if (!toLocationId) e.to = "To location is required.";
    if (fromLocationId && toLocationId && fromLocationId === toLocationId) {
      e.to = "To location must be different from From location.";
    }
    if (!transferDate) e.date = "Transfer date is required.";

    return e;
  }, [companyId, fromLocationId, toLocationId, transferDate]);

  const canCreate = !fieldErrors.general && !fieldErrors.from && !fieldErrors.to && !fieldErrors.date;

  const step = useMemo(() => {
    if (!fromLocationId || !toLocationId || (fromLocationId && toLocationId && fromLocationId === toLocationId))
      return 1;
    if (!transferDate) return 2;
    return 3;
  }, [fromLocationId, toLocationId, transferDate]);

  const onCreate = async () => {
    setSubmitError(null);

    // Mark touched so errors show
    setTouched({ from: true, to: true, date: true });

    if (!companyId) return;
    if (!canCreate) return;

    setBusy(true);
    try {
      const id = await stockTransfersApi.create({
        companyId,
        fromLocationId,
        toLocationId,
        transferDateUtc: new Date(transferDate + "T00:00:00Z").toISOString(),
        reference: reference.trim() ? reference.trim() : null,
      } as any);

      nav(`/inventory/stock-transfers/${id}/edit`);
    } catch (e: any) {
      setSubmitError(e?.message ?? "Failed to create draft");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page space-y-4 pb-24">
      <DocHeader
        title="New Stock Transfer"
        subtitle="Create a Draft header first, then add lines (GRN-style)."
        right={
          <div className="flex gap-2">
            <button
              className="btn btn-secondary"
              onClick={() => nav("/inventory/stock-transfers")}
              disabled={busy}
            >
              Cancel
            </button>
            <button className="btn btn-primary" onClick={onCreate} disabled={busy || !canCreate}>
              {busy ? "Creating…" : "Create Draft"}
            </button>
          </div>
        }
      />

      {/* Stepper (GRN-ish) */}
      <div className="card p-4 md:p-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-slate-900">Setup</div>
            <div className="text-xs text-slate-500">
              Step {step} of 3 • Route → Document info → Create
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <div className={classNames("px-2 py-1 rounded-full border", step >= 1 && "bg-slate-50 border-slate-200")}>
              1. Route
            </div>
            <div className={classNames("px-2 py-1 rounded-full border", step >= 2 && "bg-slate-50 border-slate-200")}>
              2. Info
            </div>
            <div className={classNames("px-2 py-1 rounded-full border", step >= 3 && "bg-slate-50 border-slate-200")}>
              3. Create
            </div>
          </div>
        </div>

        {(fieldErrors.general || submitError) && (
          <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-4">
            <div className="text-sm font-semibold text-rose-800">Cannot continue</div>
            <div className="text-sm text-rose-800/90 mt-1">
              {submitError ?? fieldErrors.general}
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Route Card */}
        <div className="lg:col-span-2">
          <Card title="Transfer Route" subtitle="Choose where stock moves from and to.">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <LocationSelect
                  label="From Location (Warehouse)"
                  value={fromLocationId}
                  onChange={(v) => {
                    setFromLocationId(v);
                    setTouched((t) => ({ ...t, from: true }));
                  }}
                  placeholder="Select warehouse…"
                  excludeId={toLocationId}
                />
                {touched.from && fieldErrors.from && (
                  <div className="mt-1 text-xs text-rose-600">{fieldErrors.from}</div>
                )}
              </div>

              <div>
                <LocationSelect
                  label="To Location (Branch)"
                  value={toLocationId}
                  onChange={(v) => {
                    setToLocationId(v);
                    setTouched((t) => ({ ...t, to: true }));
                  }}
                  placeholder="Select branch…"
                  excludeId={fromLocationId}
                />
                {touched.to && fieldErrors.to && (
                  <div className="mt-1 text-xs text-rose-600">{fieldErrors.to}</div>
                )}
              </div>

              {/* Route preview */}
              <div className="md:col-span-2 rounded-2xl border border-slate-100 bg-slate-50/40 p-4">
                <div className="text-xs text-slate-500">Route preview</div>
                <div className="mt-1 text-sm font-semibold text-slate-900">
                  {fromLocationId ? "Selected warehouse" : "Select warehouse"}{" "}
                  <span className="text-slate-400">→</span>{" "}
                  {toLocationId ? "Selected branch" : "Select branch"}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  You can adjust route while Draft is editable.
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Doc info Card */}
        <div>
          <Card title="Document Info" subtitle="Date and optional reference.">
            <div className="space-y-4">
              <div>
                <label className="label">Transfer Date</label>
                <input
                  className="input"
                  type="date"
                  value={transferDate}
                  onChange={(e) => {
                    setTransferDate(e.target.value);
                    setTouched((t) => ({ ...t, date: true }));
                  }}
                  onBlur={() => setTouched((t) => ({ ...t, date: true }))}
                  disabled={busy}
                />
                {touched.date && fieldErrors.date && (
                  <div className="mt-1 text-xs text-rose-600">{fieldErrors.date}</div>
                )}
                <div className="hint">Used for reporting and audit trail.</div>
              </div>

              <div>
                <label className="label">Reference (optional)</label>
                <input
                  className="input"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="Ticket # / request note"
                  disabled={busy}
                />
                <div className="hint">Helps identify the reason for transfer.</div>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-white p-4">
                <div className="text-xs text-slate-500">Draft summary</div>
                <div className="mt-2">
                  <InfoGrid>
                    <Info label="Company" value={companyId ?? "—"} />
                    <Info label="Status" value="Draft (after create)" />
                    <Info label="Next step" value="Add lines" />
                  </InfoGrid>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Sticky footer CTA (GRN-style) */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/90 backdrop-blur border-t border-slate-100">
        <div className="max-w-6xl mx-auto px-3 md:px-6 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2">
          <div className="text-xs text-slate-500">
            {canCreate
              ? "Ready to create Draft and continue to line entry."
              : "Complete required fields to continue."}
          </div>

          <div className="flex gap-2 justify-end">
            <button
              className="btn btn-secondary"
              onClick={() => nav("/inventory/stock-transfers")}
              disabled={busy}
            >
              Back
            </button>
            <button className="btn btn-primary" onClick={onCreate} disabled={busy || !canCreate}>
              {busy ? "Creating…" : "Create Draft & Continue"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
