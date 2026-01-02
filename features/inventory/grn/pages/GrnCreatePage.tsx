import { useEffect, useMemo, useState } from "react";
import { grnApi } from "../api/grnApi";
import { inventoryItemsApi } from "../../../inventoryMaster/items/api/inventoryItemsApi";
import type { InventoryItemDto } from "../../../inventoryMaster/items/types";

import type { GrnDraft, GrnLineDraft } from "../types/grn";
import { useAppScope } from "../../../../app/useAppScope";
import { useInventoryCatalogs } from "../../../../components/controls/useInventoryCatalogs";
import { SelectDropdown } from "../../../../components/controls/SelectDropdown";

const today = () => new Date().toISOString().slice(0, 10);

type FieldErrors = {
  locationId?: string;
  receiptDate?: string;
  lines?: string;
  lineErrors?: Record<number, Partial<Record<keyof GrnLineDraft, string>>>;
};
// --- UI View Models ---
type UnitOption = { code: string; name?: string };

type ItemVm = {
  id: string;
  name: string;
  code?: string;
  baseUnit: string;
  allowedUnits: UnitOption[];
};

// --- Normalizers (adapt to whatever your ItemDto looks like) ---
function toUnitOption(u: unknown): UnitOption | null {
  if (!u) return null;
  if (typeof u === "string") return { code: u };
  if (typeof u === "object") {
    const anyU = u as any;
    const code = String(anyU.code ?? anyU.unit ?? anyU.key ?? anyU.value ?? "").trim();
    if (!code) return null;
    const name = anyU.name ? String(anyU.name) : undefined;
    return { code, name };
  }
  return null;
}

function getBaseUnit(dto: InventoryItemDto): string {
  const d: any = dto;
  // try common names; adjust if your DTO uses something else
  return String(d.baseUnit ?? d.baseUnitCode ?? d.uom ?? d.unit ?? d.unitCode ?? "").trim();
}

function getAllowedUnits(dto: InventoryItemDto, baseUnit: string): UnitOption[] {
  const d: any = dto;

  // try common fields
  const raw =
    d.allowedUnits ??
    d.units ??
    d.unitOptions ??
    d.uoms ??
    d.unitList ??
    [];

  const list = (Array.isArray(raw) ? raw : [])
    .map((x: unknown) => toUnitOption(x))
    .filter((x: UnitOption | null): x is UnitOption => !!x);

  // ensure base unit is included
  if (baseUnit && !list.some(x => x.code.toLowerCase() === baseUnit.toLowerCase())) {
    list.unshift({ code: baseUnit });
  }

  return list;
}
function toItemVm(dto: InventoryItemDto): ItemVm {
  const d: any = dto;

  const id = String(d.id ?? d.itemId ?? d.inventoryItemId ?? "").trim();
  const name = String(d.name ?? d.itemName ?? d.description ?? "").trim();
  const code = d.code ? String(d.code) : (d.itemCode ? String(d.itemCode) : undefined);

  const baseUnit = getBaseUnit(dto);
  const allowedUnits = getAllowedUnits(dto, baseUnit);

  return { id, name, code, baseUnit, allowedUnits };
}

function money(n: number) {
  if (!Number.isFinite(n)) return "0.00";
  return n.toFixed(2);
}

export default function GrnCreatePage() {
  const [form, setForm] = useState<GrnDraft>({
    locationId: "",
    supplierId: null,
    receiptDate: today(),
    referenceNo: null,
    notes: null,
    lines: [],
  });



  const {companyId}=useAppScope();

  const { data, loading } = useInventoryCatalogs(companyId ?? null, true);

  const [unitId, setUnitId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [itemId, setItemId] = useState<string | null>(null);

  const unitOptions = useMemo(
    () =>
      (data?.units ?? []).map(u => ({
        value: u.id,
        label: `${u.code} — ${u.name}`,
      })),
    [data?.units]
  );

  const categoryOptions = useMemo(
    () =>
      (data?.categories ?? []).map(c => ({
        value: c.id,
        label: c.name,
      })),
    [data?.categories]
  );

  // Optional: filter items by selected category
  const itemOptions = useMemo(() => {
    const all = data?.items ?? [];
    const filtered = categoryId ? all.filter(i => i.categoryId === categoryId) : all;

    return filtered.map(i => ({
      value: i.id,
      label: i.sku ? `${i.name} (${i.sku})` : i.name,
    }));
  }, [data?.items, categoryId]);





  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [posting, setPosting] = useState(false);

  // ✅ Items for dropdown
  const [items, setItems] = useState<ItemVm[]>([]);
  const [itemsLoading, setItemsLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
       const res = await inventoryItemsApi.list(companyId);
      const list: InventoryItemDto[] = res.data ?? [];
        const normalized: ItemVm[] = list.map((it: InventoryItemDto) => toItemVm(it));

        setItems(normalized);

      } finally {
        if (alive) setItemsLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  const itemById = useMemo(() => {
  const map = new Map<string, ItemVm>();
  items.forEach(i => map.set(i.id, i));
  return map;
    }, [items]);


  const subtotal = useMemo(() => {
    return form.lines.reduce((sum, l) => sum + (Number(l.qty) || 0) * (Number(l.unitCost) || 0), 0);
  }, [form.lines]);

  const setHeader = (patch: Partial<GrnDraft>) => setForm(f => ({ ...f, ...patch }));

  const addLine = () => {
    const newLine: GrnLineDraft = {
      inventoryItemId: "",
      itemName: "",
      qty: 1,
      unit: "",
      unitCost: 0,
      expiryDate: null,
      batchNo: null,
    };
    setForm(f => ({ ...f, lines: [...f.lines, newLine] }));
  };

  const removeLine = (idx: number) => {
    setForm(f => ({ ...f, lines: f.lines.filter((_, i) => i !== idx) }));
    setErrors(e => {
      const next: FieldErrors = { ...e };
      if (next.lineErrors) {
        const newMap: FieldErrors["lineErrors"] = {};
        Object.entries(next.lineErrors).forEach(([k, v]) => {
          const i = Number(k);
          if (i < idx) newMap![i] = v;
          else if (i > idx) newMap![i - 1] = v;
        });
        next.lineErrors = newMap;
      }
      return next;
    });
  };

  const updateLine = (idx: number, patch: Partial<GrnLineDraft>) => {
    setForm(f => ({
      ...f,
      lines: f.lines.map((l, i) => (i === idx ? { ...l, ...patch } : l)),
    }));
  };

  const validate = (current: GrnDraft): FieldErrors => {
    const e: FieldErrors = {};
    if (!current.locationId?.trim()) e.locationId = "Location is required.";
    if (!current.receiptDate?.trim()) e.receiptDate = "Receipt date is required.";
    if (!current.lines?.length) e.lines = "Add at least one line.";

    const lineErrors: FieldErrors["lineErrors"] = {};
    current.lines.forEach((l, idx) => {
      const le: Partial<Record<keyof GrnLineDraft, string>> = {};
      if (!l.inventoryItemId?.trim()) le.inventoryItemId = "Item is required.";
      if (!l.unit?.trim()) le.unit = "Unit is required.";
      if (!l.qty || l.qty <= 0) le.qty = "Qty must be > 0.";
      if (l.unitCost < 0) le.unitCost = "Unit cost cannot be negative.";
      if (Object.keys(le).length) lineErrors[idx] = le;
    });

    if (Object.keys(lineErrors).length) e.lineErrors = lineErrors;
    return e;
  };

  const hasErrors = (e: FieldErrors) =>
    !!(e.locationId || e.receiptDate || e.lines || (e.lineErrors && Object.keys(e.lineErrors).length));

  const saveDraft = async () => {
    const e = validate(form);
    setErrors(e);
    if (hasErrors(e)) return;

    setSaving(true);
    try {
      await grnApi.createDraft(form);
      alert("GRN saved as draft.");
    } finally {
      setSaving(false);
    }
  };

  const postGrn = async () => {
    const e = validate(form);
    setErrors(e);
    if (hasErrors(e)) return;

    setPosting(true);
    try {
      await grnApi.post(form);
      alert("GRN posted successfully.");

      setForm({
        locationId: "",
        supplierId: null,
        receiptDate: today(),
        referenceNo: null,
        notes: null,
        lines: [],
      });
      setErrors({});
    } finally {
      setPosting(false);
    }
  };

  return (
    <div style={{ padding: 16, maxWidth: 1200, margin: "0 auto" }}>
      {/* Page Header */}
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12 }}>
        <div>
          <div style={{ fontSize: 22, fontWeight: 700 }}>New GRN</div>
          <div style={{ opacity: 0.75, marginTop: 4 }}>
            Receive goods into a location or Central Warehouse and create stock.
          </div>
        </div>
        <div style={{ textAlign: "right", opacity: 0.85 }}>
          <div style={{ fontSize: 13 }}>Subtotal</div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{money(subtotal)}</div>
        </div>
      </div>

      {/* Header Card */}
      <div style={cardStyle}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: 12 }}>
          <div style={{ gridColumn: "span 3" }}>
            <label style={labelStyle}>Location *</label>
            <input
              style={inputStyle(!!errors.locationId)}
              value={form.locationId}
              onChange={e => setHeader({ locationId: e.target.value })}
              placeholder="e.g. Central Warehouse"
            />
            {errors.locationId && <div style={errorStyle}>{errors.locationId}</div>}
          </div>

          <div style={{ gridColumn: "span 3" }}>
            <label style={labelStyle}>Supplier</label>
            <input
              style={inputStyle(false)}
              value={form.supplierId ?? ""}
              onChange={e => setHeader({ supplierId: e.target.value || null })}
              placeholder="Supplier Id (or selector later)"
            />
          </div>

          <div style={{ gridColumn: "span 3" }}>
            <label style={labelStyle}>Receipt Date *</label>
            <input
              style={inputStyle(!!errors.receiptDate)}
              type="date"
              value={form.receiptDate}
              onChange={e => setHeader({ receiptDate: e.target.value })}
            />
            {errors.receiptDate && <div style={errorStyle}>{errors.receiptDate}</div>}
          </div>

          <div style={{ gridColumn: "span 3" }}>
            <label style={labelStyle}>Reference No</label>
            <input
              style={inputStyle(false)}
              value={form.referenceNo ?? ""}
              onChange={e => setHeader({ referenceNo: e.target.value || null })}
              placeholder="Invoice / Delivery Note #"
            />
          </div>

          <div style={{ gridColumn: "span 12" }}>
            <label style={labelStyle}>Notes</label>
            <textarea
              style={{ ...inputStyle(false), minHeight: 72, resize: "vertical" }}
              value={form.notes ?? ""}
              onChange={e => setHeader({ notes: e.target.value || null })}
              placeholder="Optional receiving notes…"
            />
          </div>
        </div>
      </div>

      {/* Lines Card */}
      <div style={cardStyle}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700 }}>Lines</div>
            <div style={{ opacity: 0.75, marginTop: 4 }}>
              Select an item, then choose an appropriate unit.
            </div>
          </div>

          <button style={primaryBtn} onClick={addLine}>
            + Add Line
          </button>
        </div>

        {errors.lines && <div style={{ ...errorStyle, marginTop: 10 }}>{errors.lines}</div>}

        <div style={{ marginTop: 14, overflowX: "auto" }}>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>Item *</th>
                <th style={thStyle}>Qty *</th>
                <th style={thStyle}>Unit *</th>
                <th style={thStyle}>Unit Cost</th>
                <th style={thStyle}>Category</th>
                <th style={thStyle}>Batch</th>
                <th style={thStyle}>Expiry</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Line Total</th>
                <th style={thStyle}></th>
              </tr>
            </thead>
            <tbody>
              {form.lines.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ padding: 18, opacity: 0.75 }}>
                    No lines yet. Click <b>Add Line</b> to start receiving goods.
                  </td>
                </tr>
              ) : (
                form.lines.map((l, idx) => {
                  const le = errors.lineErrors?.[idx] ?? {};
                  const lineTotal = (Number(l.qty) || 0) * (Number(l.unitCost) || 0);

                  const selected = l.inventoryItemId ? itemById.get(l.inventoryItemId) : undefined;
                  const units =
                    selected?.allowedUnits?.length
                      ? selected.allowedUnits
                      : selected?.baseUnit
                        ? [{ code: selected.baseUnit }]
                        : [];

                  return (
                    <tr key={idx}>
                      {/* ✅ Item dropdown */}
                      <td style={tdStyle}>
                        <select
                          style={inputStyle(!!le.inventoryItemId)}
                          value={l.inventoryItemId}
                          disabled={itemsLoading}
                          onChange={e => {
                            const id = e.target.value;
                            const it = id ? itemById.get(id) : undefined;

                            const defaultUnit =
                              it?.baseUnit ||
                              it?.allowedUnits?.[0]?.code ||
                              "";

                            updateLine(idx, {
                              inventoryItemId: id,
                              itemName: it?.name ?? "",
                              unit: defaultUnit,
                            });
                          }}
                        >
                          <option value="">
                            {itemsLoading ? "Loading items..." : "Select item"}
                          </option>
                          {items.map(it => (
                            <option key={it.id} value={it.id}>
                              {(it.code ? `${it.code} - ` : "") + it.name}
                            </option>
                          ))}
                        </select>
                        {le.inventoryItemId && <div style={errorStyle}>{le.inventoryItemId}</div>}
                        <div style={{ gridColumn: "span 4" }}>
                          <SelectDropdown
                            label="Item"
                            value={itemId}
                            options={itemOptions}
                            loading={loading}
                            placeholder="Select item…"
                            onChange={setItemId}
                          />
                        </div>
                      </td>

                      <td style={tdStyle}>
                        <input
                          style={inputStyle(!!le.qty)}
                          type="number"
                          min={0}
                          value={l.qty}
                          onChange={e => updateLine(idx, { qty: Number(e.target.value) })}
                        />
                        {le.qty && <div style={errorStyle}>{le.qty}</div>}
                      </td>

                      {/* ✅ Unit dropdown depends on item */}
                      <td style={tdStyle}>
                        <select
                          style={inputStyle(!!le.unit)}
                          value={l.unit}
                          disabled={!selected}
                          onChange={e => updateLine(idx, { unit: e.target.value })}
                        >
                          <option value="">
                            {selected ? "Select unit" : "Select item first"}
                          </option>
                          {units.map((u: UnitOption) => (

                            <option key={u.code} value={u.code}>
                              {"name" in u && (u as any).name
                                ? `${(u as any).name} (${u.code})`
                                : u.code}
                            </option>
                          ))}
                        </select>
                        {le.unit && <div style={errorStyle}>{le.unit}</div>}


                        <div style={{ gridColumn: "span 4" }}>
                          <SelectDropdown
                            label="Unit"
                            value={unitId}
                            options={unitOptions}
                            loading={loading}
                            placeholder="Select unit…"
                            onChange={setUnitId}
                          />
                        </div>

                      </td>
                      <td>  
                          <div style={{ gridColumn: "span 4" }}>
                              <SelectDropdown
                                label="Category"
                                value={categoryId}
                                options={categoryOptions}
                                loading={loading}
                                placeholder="Select category…"
                                onChange={(v) => {
                                  setCategoryId(v);
                                  setItemId(null); // reset item when category changes
                                }}
                              />
                            </div>
                      </td>
                      <td style={tdStyle}>
                        <input
                          style={inputStyle(!!le.unitCost)}
                          type="number"
                          min={0}
                          value={l.unitCost}
                          onChange={e => updateLine(idx, { unitCost: Number(e.target.value) })}
                        />
                        {le.unitCost && <div style={errorStyle}>{le.unitCost}</div>}
                      </td>

                      <td style={tdStyle}>
                        <input
                          style={inputStyle(false)}
                          value={l.batchNo ?? ""}
                          onChange={e => updateLine(idx, { batchNo: e.target.value || null })}
                          placeholder="Optional"
                        />
                      </td>

                      <td style={tdStyle}>
                        <input
                          style={inputStyle(false)}
                          type="date"
                          value={l.expiryDate ?? ""}
                          onChange={e => updateLine(idx, { expiryDate: e.target.value || null })}
                        />
                      </td>

                      <td style={{ ...tdStyle, textAlign: "right", fontWeight: 700 }}>
                        {money(lineTotal)}
                      </td>

                      <td style={tdStyle}>
                        <button style={dangerBtn} onClick={() => removeLine(idx)}>
                          Remove
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12 }}>
          <div style={{ minWidth: 280 }}>
            <div style={totRow}>
              <span style={{ opacity: 0.75 }}>Subtotal</span>
              <b>{money(subtotal)}</b>
            </div>
            <div style={{ ...totRow, marginTop: 6, fontSize: 16 }}>
              <span>Total</span>
              <b>{money(subtotal)}</b>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Action Bar */}
      <div style={stickyBar}>
        <div style={{ opacity: 0.85 }}>
          <b>Tip:</b> Save Draft first, then Post when you confirm quantities & cost.
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <button style={secondaryBtn} onClick={saveDraft} disabled={saving || posting}>
            {saving ? "Saving..." : "Save Draft"}
          </button>

          <button style={primaryBtn} onClick={postGrn} disabled={saving || posting}>
            {posting ? "Posting..." : "Post GRN"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Styles ---------------- */
const cardStyle: React.CSSProperties = {
  marginTop: 14,
  border: "1px solid rgba(0,0,0,0.10)",
  borderRadius: 12,
  padding: 14,
  background: "white",
};

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: 12,
  fontWeight: 700,
  opacity: 0.75,
  marginBottom: 6,
};

const inputStyle = (invalid: boolean): React.CSSProperties => ({
  width: "100%",
  padding: "10px 10px",
  borderRadius: 10,
  border: invalid ? "1px solid rgba(220, 38, 38, 0.9)" : "1px solid rgba(0,0,0,0.15)",
  outline: "none",
  background: "white",
});

const errorStyle: React.CSSProperties = {
  color: "rgb(220, 38, 38)",
  fontSize: 12,
  marginTop: 6,
};

const tableStyle: React.CSSProperties = {
  width: "100%",
  borderCollapse: "separate",
  borderSpacing: 0,
  border: "1px solid rgba(0,0,0,0.10)",
  borderRadius: 12,
  overflow: "hidden",
};

const thStyle: React.CSSProperties = {
  textAlign: "left",
  fontSize: 12,
  padding: "10px 10px",
  background: "rgba(0,0,0,0.03)",
  borderBottom: "1px solid rgba(0,0,0,0.10)",
  whiteSpace: "nowrap",
};

const tdStyle: React.CSSProperties = {
  padding: "10px 10px",
  borderBottom: "1px solid rgba(0,0,0,0.06)",
  verticalAlign: "top",
};

const totRow: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  padding: "8px 0",
};

const primaryBtn: React.CSSProperties = {
  padding: "10px 14px",
  borderRadius: 10,
  border: "1px solid rgba(0,0,0,0.15)",
  background: "black",
  color: "white",
  fontWeight: 700,
  cursor: "pointer",
};

const secondaryBtn: React.CSSProperties = {
  padding: "10px 14px",
  borderRadius: 10,
  border: "1px solid rgba(0,0,0,0.15)",
  background: "white",
  color: "black",
  fontWeight: 700,
  cursor: "pointer",
};

const dangerBtn: React.CSSProperties = {
  padding: "8px 10px",
  borderRadius: 10,
  border: "1px solid rgba(220, 38, 38, 0.35)",
  background: "rgba(220, 38, 38, 0.08)",
  color: "rgb(220, 38, 38)",
  fontWeight: 700,
  cursor: "pointer",
};

const stickyBar: React.CSSProperties = {
  position: "sticky",
  bottom: 0,
  marginTop: 14,
  padding: 12,
  borderRadius: 12,
  border: "1px solid rgba(0,0,0,0.12)",
  background: "rgba(255,255,255,0.95)",
  backdropFilter: "blur(6px)",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
};



