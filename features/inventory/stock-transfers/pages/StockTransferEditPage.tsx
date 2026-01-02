// src/features/inventory/stockTransfers/pages/StockTransferEditPage.tsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAppScope } from "../../../../app/useAppScope";
import { usePageMeta } from "../../../../hooks/usePageMeta";
import { stockTransfersApi } from "../api/stockTransfersApi";
import type { StockTransferDetailDto, StockTransferStatus } from "../types";
import { DocHeader, StatusPill, KpiRow, Kpi, Card } from "../../../../shared/ui/DocUI";

/** ---------- Location Select (wire to your real endpoint) ---------- */
type LocationLiteDto = { id: string; name: string };

async function listLocations(companyId: string): Promise<LocationLiteDto[]> {
  // TODO: replace with real call, e.g.
  // return locationsApi.list(companyId)
  // For now return empty so page still compiles.
  void companyId;
  return [];
}

function LocationSelect(props: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  options: LocationLiteDto[];
  placeholder?: string;
  exclude?: string;
}) {
  const { label, value, onChange, disabled, options, placeholder = "Select…", exclude } = props;
  const filtered = exclude ? options.filter((x) => x.id !== exclude) : options;

  return (
    <div>
      <label className="label">{label}</label>
      <div className="relative">
        <select
          className="input pr-10"
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">{placeholder}</option>
          {filtered.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
        <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
          ▾
        </div>
      </div>
      <div className="hint">User selects by name — IDs are never displayed.</div>
    </div>
  );
}

/** ---------- Helpers ---------- */
const statusTone: Record<StockTransferStatus, string> = {
  Draft: "bg-slate-100 text-slate-700",
  Submitted: "bg-amber-100 text-amber-800",
  Approved: "bg-blue-100 text-blue-800",
  Rejected: "bg-rose-100 text-rose-800",
  Posted: "bg-emerald-100 text-emerald-800",
  Reversed: "bg-purple-100 text-purple-800",
};

function toDateInput(isoOrUtc?: string | null): string {
  if (!isoOrUtc) return "";
  const d = new Date(isoOrUtc);
  if (Number.isNaN(d.getTime())) return "";
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function qtyOk(value: string) {
  const v = value.trim();
  if (!v) return false;
  const n = Number(v);
  return Number.isFinite(n) && n > 0;
}

function canEdit(status: StockTransferStatus) {
  return status === "Draft" || status === "Rejected";
}
function canSubmit(status: StockTransferStatus) {
  return status === "Draft" || status === "Rejected";
}
function canCancel(status: StockTransferStatus) {
  return status === "Submitted" || status === "Approved";
}
function canPost(status: StockTransferStatus) {
  return status === "Approved";
}

/** ---------- Form types (same idea as your uploaded file) ---------- */
type FormLine = {
  itemId: string;
  itemName?: string; // display only
  uomName?: string; // display only
  requestedQty: string; // keep as string for inputs
  note?: string | null;
};

type FormState = {
  transferDate: string; // yyyy-mm-dd
  reference: string;
  fromLocationId: string;
  toLocationId: string;
  lines: FormLine[];
};

export default function StockTransferEditPage() {
  const { id } = useParams<{ id: string }>();
  const nav = useNavigate();
  const { companyId } = useAppScope();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [acting, setActing] = useState<null | "submit" | "cancel" | "post">(null);

  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [detail, setDetail] = useState<StockTransferDetailDto | null>(null);
  const [form, setForm] = useState<FormState>({
    transferDate: toDateInput(new Date().toISOString()),
    reference: "",
    fromLocationId: "",
    toLocationId: "",
    lines: [],
  });

  const [locations, setLocations] = useState<LocationLiteDto[]>([]);
  const [locLoading, setLocLoading] = useState(false);

  usePageMeta({
    title: "Stock Transfer",
    subtitle: "Edit transfer and manage workflow actions",
  });

  const status: StockTransferStatus = (detail as any)?.status ?? "Draft";
  const editable = detail ? canEdit(status) : false;

  useEffect(() => {
    let alive = true;

    async function load() {
      if (!companyId) {
        setLoading(false);
        setError("Select company.");
        return;
      }
      if (!id) {
        setLoading(false);
        setError("Transfer id is missing.");
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const d = await stockTransfersApi.get(id);
        if (!alive) return;

        setDetail(d);

        setForm({
          transferDate: toDateInput((d as any).transferDateUtc ?? (d as any).transferDate ?? new Date().toISOString()),
          reference: (d as any).reference ?? "",
          fromLocationId: (d as any).fromLocationId ?? "",
          toLocationId: (d as any).toLocationId ?? "",
          lines: ((d as any).items ?? (d as any).lines ?? []).map((x: any) => ({
            itemId: x.itemId ?? x.itemCode ?? "",
            itemName: x.itemName ?? x.name ?? "",
            uomName: x.uomName ?? x.uom ?? "",
            requestedQty: String(x.quantity ?? x.requestedQty ?? x.qty ?? ""),
            note: x.note ?? null,
          })),
        });
      } catch (e: any) {
        if (!alive) return;
        setError(e?.message ?? "Failed to load stock transfer.");
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    }

    load();
    return () => {
      alive = false;
    };
  }, [companyId, id]);

  useEffect(() => {
    let alive = true;
    async function loadLocations() {
      if (!companyId) return;
      setLocLoading(true);
      try {
        const rows = await listLocations(companyId);
        if (!alive) return;
        setLocations(rows);
      } finally {
        if (alive) setLocLoading(false);
      }
    }
    loadLocations();
    return () => {
      alive = false;
    };
  }, [companyId]);

  const totals = useMemo(() => {
    const lines = form.lines.length;
    const qty = form.lines.reduce((a, b) => a + (Number(b.requestedQty) || 0), 0);
    return { lines, qty };
  }, [form.lines]);

  const validation = useMemo(() => {
    const issues: string[] = [];
    if (!form.fromLocationId) issues.push("From location is required.");
    if (!form.toLocationId) issues.push("To location is required.");
    if (form.fromLocationId && form.toLocationId && form.fromLocationId === form.toLocationId) {
      issues.push("From and To locations cannot be the same.");
    }
    if (!form.transferDate) issues.push("Transfer date is required.");
    if (!form.lines.length) issues.push("At least one line is required.");

    for (let i = 0; i < form.lines.length; i++) {
      const l = form.lines[i];
      if (!l.itemId) issues.push(`Line ${i + 1}: item is required.`);
      if (!qtyOk(l.requestedQty)) issues.push(`Line ${i + 1}: quantity must be greater than 0.`);
    }

    return { ok: issues.length === 0, issues };
  }, [form]);

  function updateLine(idx: number, patch: Partial<FormLine>) {
    setForm((s) => {
      const copy = [...s.lines];
      copy[idx] = { ...copy[idx], ...patch };
      return { ...s, lines: copy };
    });
  }

  function removeLine(idx: number) {
    setForm((s) => ({ ...s, lines: s.lines.filter((_, i) => i !== idx) }));
  }

  function addEmptyLine() {
    setForm((s) => ({
      ...s,
      lines: [
        ...s.lines,
        { itemId: "", itemName: "", uomName: "", requestedQty: "", note: "" },
      ],
    }));
  }

  async function saveDraft() {
    if (!detail || !id) return;

    if (!validation.ok) {
      setToast(null);
      setError(validation.issues.join(" "));
      return;
    }

    setSaving(true);
    setError(null);
    setToast(null);

    try {
      // Keep your payload mapping exactly like your uploaded file (codes stored internally) :contentReference[oaicite:2]{index=2}
      await stockTransfersApi.update(id, {
        companyId,
        transferDate: form.transferDate,
        reference: form.reference?.trim() || null,
        fromLocationCode: form.fromLocationId,
        toLocationCode: form.toLocationId,
        items: form.lines.map((l) => ({
          itemCode: l.itemId,
          quantity: Number(l.requestedQty),
          note: l.note?.trim() || null,
        })),
      } as any);

      const fresh = await stockTransfersApi.get(id);
      setDetail(fresh);
      setToast("Saved.");
    } catch (e: any) {
      setError(e?.message ?? "Failed to save.");
    } finally {
      setSaving(false);
    }
  }

  async function doAction(kind: "submit" | "cancel" | "post") {
    if (!id) return;

    setActing(kind);
    setError(null);
    setToast(null);

    try {
      if (kind === "submit") {
        if (!validation.ok) {
          setError(validation.issues.join(" "));
          return;
        }
        await stockTransfersApi.submit(id);
        setToast("Submitted for approval.");
      } else if (kind === "cancel") {
        await stockTransfersApi.cancel(id);
        setToast("Cancelled.");
      } else {
        await stockTransfersApi.post(id);
        setToast("Posted.");
      }

      const fresh = await stockTransfersApi.get(id);
      setDetail(fresh);
    } catch (e: any) {
      setError(e?.message ?? "Action failed.");
    } finally {
      setActing(null);
    }
  }

  if (!companyId) return <div className="p-4">Select company</div>;

  return (
    <div className="page space-y-4 pb-24">
      <DocHeader
        title={
          <div className="flex items-center gap-2 min-w-0">
            <span className="truncate">
              Stock Transfer <span className="font-semibold">{(detail as any)?.transferNumber ?? ""}</span>
            </span>
            {detail ? <StatusPill text={status} tone={statusTone[status]} /> : null}
          </div>
        }
        subtitle="Edit transfer and manage workflow actions (GRN-style)."
        right={
          <div className="flex gap-2">
            <button className="btn btn-secondary" onClick={() => nav("/inventory/stock-transfers")}>
              Back
            </button>
            <button
              className="btn btn-primary"
              disabled={!editable || saving}
              onClick={saveDraft}
              title={!editable ? "Only Draft/Rejected transfers can be edited." : "Save changes"}
            >
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        }
      />

      {loading && <div className="card p-4 text-sm text-slate-500">Loading…</div>}
      {error && <div className="card p-4 border border-rose-200 bg-rose-50 text-rose-800 text-sm">{error}</div>}
      {toast && <div className="card p-4 border border-emerald-200 bg-emerald-50 text-emerald-800 text-sm">{toast}</div>}

      {!loading && detail && (
        <>
          <KpiRow>
            <Kpi label="Lines" value={totals.lines} />
            <Kpi label="Total Qty" value={totals.qty} />
            <Kpi label="From" value={(detail as any).fromLocationName ?? "—"} />
            <Kpi label="To" value={(detail as any).toLocationName ?? "—"} />
            <Kpi label="Status" value={status} />
          </KpiRow>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card title="Transfer Header" subtitle="Select locations and set reference/date.">
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="label">Transfer date</label>
                  <input
                    className="input"
                    type="date"
                    value={form.transferDate}
                    onChange={(e) => setForm((s) => ({ ...s, transferDate: e.target.value }))}
                    disabled={!editable}
                  />
                </div>

                <div>
                  <label className="label">Reference (optional)</label>
                  <input
                    className="input"
                    value={form.reference}
                    onChange={(e) => setForm((s) => ({ ...s, reference: e.target.value }))}
                    placeholder="PO #, request ticket, etc."
                    disabled={!editable}
                  />
                </div>

                <LocationSelect
                  label={`From location ${locLoading ? "(loading…)" : ""}`}
                  value={form.fromLocationId}
                  onChange={(v) => setForm((s) => ({ ...s, fromLocationId: v }))}
                  disabled={!editable || locLoading}
                  options={locations}
                  placeholder="Select warehouse…"
                  exclude={form.toLocationId || undefined}
                />

                <LocationSelect
                  label={`To location ${locLoading ? "(loading…)" : ""}`}
                  value={form.toLocationId}
                  onChange={(v) => setForm((s) => ({ ...s, toLocationId: v }))}
                  disabled={!editable || locLoading}
                  options={locations}
                  placeholder="Select branch…"
                  exclude={form.fromLocationId || undefined}
                />
              </div>

              {!validation.ok && (
                <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-3 text-amber-800 text-sm">
                  <div className="font-semibold">Fix before saving/submitting:</div>
                  <ul className="mt-2 list-disc pl-5 space-y-1">
                    {validation.issues.slice(0, 8).map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                    {validation.issues.length > 8 ? <li>…and {validation.issues.length - 8} more</li> : null}
                  </ul>
                </div>
              )}
            </Card>

            <div className="lg:col-span-2">
              <div className="card">
                <div className="p-4 md:p-5 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">Transfer Lines</div>
                    <div className="text-xs text-slate-500">Items and quantities to move.</div>
                  </div>

                  <button className="btn btn-secondary" disabled={!editable} onClick={addEmptyLine}>
                    + Add line
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="table w-full min-w-[900px]">
                    <thead>
                      <tr className="text-xs text-slate-500">
                        <th className="text-left p-3">Item</th>
                        <th className="text-left p-3">UOM</th>
                        <th className="text-right p-3">Quantity</th>
                        <th className="text-left p-3">Note</th>
                        <th className="text-right p-3">Actions</th>
                      </tr>
                    </thead>

                    <tbody>
                      {form.lines.map((l, idx) => (
                        <tr key={`${l.itemId || "new"}-${idx}`} className="border-t border-slate-100 align-top">
                          <td className="p-3">
                            {/* Replace this with ItemPicker later; keep id internal */}
                            <input
                              className="input"
                              value={l.itemName ?? ""}
                              onChange={(e) => updateLine(idx, { itemName: e.target.value })}
                              placeholder="Search/select item (picker)"
                              disabled={!editable}
                            />
                            <div className="mt-1 text-[11px] text-slate-500">
                              Item selection should set itemId internally (no IDs displayed).
                            </div>
                          </td>

                          <td className="p-3">
                            <input className="input bg-slate-50" value={l.uomName ?? ""} placeholder="Auto" disabled />
                          </td>

                          <td className="p-3 text-right">
                            <input
                              className="input text-right"
                              value={l.requestedQty}
                              onChange={(e) => updateLine(idx, { requestedQty: e.target.value })}
                              placeholder="0"
                              inputMode="decimal"
                              disabled={!editable}
                            />
                            {!qtyOk(l.requestedQty) ? (
                              <div className="mt-1 text-[11px] text-rose-600">Enter quantity &gt; 0</div>
                            ) : null}
                          </td>

                          <td className="p-3">
                            <input
                              className="input"
                              value={l.note ?? ""}
                              onChange={(e) => updateLine(idx, { note: e.target.value })}
                              placeholder="Optional"
                              disabled={!editable}
                            />
                          </td>

                          <td className="p-3 text-right">
                            <button className="btn btn-danger" disabled={!editable} onClick={() => removeLine(idx)}>
                              Remove
                            </button>
                          </td>
                        </tr>
                      ))}

                      {form.lines.length === 0 && (
                        <tr>
                          <td colSpan={5} className="p-8 text-center text-sm text-slate-500">
                            No lines yet. Click <span className="font-semibold">Add line</span> to start.
                          </td>
                        </tr>
                      )}
                    </tbody>

                    {form.lines.length > 0 && (
                      <tfoot>
                        <tr className="border-t border-slate-200 bg-slate-50/60">
                          <td className="p-3 text-sm font-semibold text-slate-900">Totals</td>
                          <td className="p-3" />
                          <td className="p-3 text-right text-sm font-semibold text-slate-900">{totals.qty}</td>
                          <td className="p-3" />
                          <td className="p-3" />
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              </div>
            </div>
          </div>

          {/* Sticky workflow actions (GRN style) */}
          <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/90 backdrop-blur border-t border-slate-100">
            <div className="max-w-6xl mx-auto px-3 md:px-6 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2">
              <div className="text-xs text-slate-500">
                {acting ? "Working…" : editable ? "Review and save, then submit when ready." : "Read-only in current status."}
              </div>

              <div className="flex gap-2 justify-end">
                <button className="btn btn-secondary" onClick={() => nav(`/inventory/stock-transfers/${id}`)}>
                  View
                </button>

                <button className="btn btn-primary" disabled={!editable || saving} onClick={saveDraft}>
                  {saving ? "Saving…" : "Save"}
                </button>

                <button
                  className="btn btn-primary"
                  disabled={!canSubmit(status) || acting !== null}
                  onClick={() => doAction("submit")}
                >
                  {acting === "submit" ? "Submitting…" : "Submit"}
                </button>

                <button
                  className="btn btn-secondary"
                  disabled={!canCancel(status) || acting !== null}
                  onClick={() => doAction("cancel")}
                >
                  {acting === "cancel" ? "Cancelling…" : "Cancel"}
                </button>

                <button
                  className="btn btn-primary"
                  disabled={!canPost(status) || acting !== null}
                  onClick={() => doAction("post")}
                >
                  {acting === "post" ? "Posting…" : "Post"}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
