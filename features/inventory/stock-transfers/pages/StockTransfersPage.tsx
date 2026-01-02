import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppScope } from "../../../../app/useAppScope";
import { stockTransfersApi } from "../api/stockTransfersApi";
import type { StockTransferListDto, StockTransferStatus } from "../types";

function money(n: number) {
  if (!Number.isFinite(n)) return "0.00";
  return n.toFixed(2);
}

function safeNum(x: unknown) {
  const n = typeof x === "number" ? x : Number(x);
  return Number.isFinite(n) ? n : 0;
}

const ALL_STATUSES: StockTransferStatus[] = [
  "Draft",
  "Submitted",
  "Approved",
  "Rejected",
  "Posted",
  "Reversed",
];

const statusBadge = (s: StockTransferStatus): React.CSSProperties => {
  switch (s) {
    case "Draft":
      return pill("rgba(15, 23, 42, 0.08)", "rgb(51, 65, 85)");
    case "Submitted":
      return pill("rgba(245, 158, 11, 0.18)", "rgb(146, 64, 14)");
    case "Approved":
      return pill("rgba(59, 130, 246, 0.14)", "rgb(30, 64, 175)");
    case "Rejected":
      return pill("rgba(244, 63, 94, 0.12)", "rgb(159, 18, 57)");
    case "Posted":
      return pill("rgba(16, 185, 129, 0.14)", "rgb(6, 95, 70)");
    case "Reversed":
      return pill("rgba(168, 85, 247, 0.14)", "rgb(88, 28, 135)");
    default:
      return pill("rgba(0,0,0,0.06)", "rgba(0,0,0,0.7)");
  }
};

const pill = (bg: string, fg: string): React.CSSProperties => ({
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
  padding: "6px 10px",
  borderRadius: 999,
  fontSize: 12,
  fontWeight: 800,
  background: bg,
  color: fg,
  border: "1px solid rgba(0,0,0,0.10)",
  whiteSpace: "nowrap",
});

export default function StockTransfersPage() {
  const nav = useNavigate();
  const { companyId } = useAppScope();

  const [rows, setRows] = useState<StockTransferListDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // GRN-style filter controls
  const [status, setStatus] = useState<"" | StockTransferStatus>("");
  const [q, setQ] = useState("");

  const load = async () => {
    if (!companyId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await stockTransfersApi.list(companyId, status || null);
      setRows(data ?? []);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load stock transfers");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId, status]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return rows;

    return rows.filter((r) => {
      const anyR: any = r;
      const transferNo = String(anyR.transferNumber ?? anyR.transferNo ?? "");
      const reference = String(anyR.reference ?? "");
      const from = String(anyR.fromLocationName ?? "");
      const to = String(anyR.toLocationName ?? "");
      const s = String(anyR.status ?? "");
      const hay = `${transferNo} ${reference} ${from} ${to} ${s}`.toLowerCase();
      return hay.includes(term);
    });
  }, [rows, q]);

  const stats = useMemo(() => {
    const by = (s: StockTransferStatus) => rows.filter((r) => r.status === s).length;
    const totalQty = rows.reduce((a, r) => a + safeNum((r as any).totalQuantity), 0);
    const totalValue = rows.reduce((a, r) => a + safeNum((r as any).totalValue), 0);

    return {
      total: rows.length,
      draft: by("Draft"),
      submitted: by("Submitted"),
      approved: by("Approved"),
      posted: by("Posted"),
      totalQty,
      totalValue,
    };
  }, [rows]);

  if (!companyId) return <div style={{ padding: 16 }}>Select company</div>;

  return (
      <div
  style={{ padding: 16, maxWidth: 1200,  margin: "0 auto", color: "#0f172a", // slate-900
  }}
>

      {/* Page Header (GRN style) */}
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12 }}>
        <div>
         <div>
            <div style={headerTitle}>Stock Transfers</div>
            <div style={headerSub}>
              HQ warehouse distributes inventory to branches through approved transfers.
            </div>
          </div>

        </div>

        <div style={{ textAlign: "right", opacity: 0.85 }}>
          <div style={{ fontSize: 13 }}>Total Value</div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{money(stats.totalValue)}</div>
        </div>
      </div>

      {/* KPI / Summary Card */}
      <div style={cardStyle}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(12, 1fr)", gap: 12 }}>
          <div style={kpiBox(3)}>
            <div style={kpiLabel}>Total</div>
            <div style={kpiValue}>{stats.total}</div>
          </div>
          <div style={kpiBox(3)}>
            <div style={kpiLabel}>Draft</div>
            <div style={kpiValue}>{stats.draft}</div>
          </div>
          <div style={kpiBox(3)}>
            <div style={kpiLabel}>Submitted</div>
            <div style={kpiValue}>{stats.submitted}</div>
          </div>
          <div style={kpiBox(3)}>
            <div style={kpiLabel}>Approved</div>
            <div style={kpiValue}>{stats.approved}</div>
          </div>

          <div style={kpiBox(4)}>
            <div style={kpiLabel}>Posted</div>
            <div style={kpiValue}>{stats.posted}</div>
          </div>
          <div style={kpiBox(4)}>
            <div style={kpiLabel}>Total Qty</div>
            <div style={kpiValue}>{stats.totalQty}</div>
          </div>
          <div style={kpiBox(4)}>
            <div style={kpiLabel}>Workflow</div>
            <div style={kpiValueSm}>Approval → Post</div>
          </div>
        </div>
      </div>

      {/* Filters + Table Card */}
      <div style={cardStyle}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700 }}>Transfers</div>
            <div style={{ opacity: 0.75, marginTop: 4 }}>Filter by status or search, then open a transfer.</div>
          </div>

          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <input
              style={inputStyle(false)}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search transfer no, reference, route…"
            />

            <select style={inputStyle(false)} value={status} onChange={(e) => setStatus(e.target.value as any)}>
              <option value="">All statuses</option>
              {ALL_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <button style={secondaryBtn} onClick={load} disabled={loading}>
              {loading ? "Refreshing..." : "Refresh"}
            </button>

            <button style={primaryBtn} onClick={() => nav("/inventory/stock-transfers/new")}>
              + New Transfer
            </button>
          </div>
        </div>

        {error && <div style={{ ...errorStyle, marginTop: 10 }}>{error}</div>}

        <div style={{ marginTop: 14, overflowX: "auto" }}>
          <table style={tableStyle}>
            <thead>
              <tr>
                <th style={thStyle}>Transfer</th>
                <th style={thStyle}>Route</th>
                <th style={thStyle}>Date</th>
                <th style={thStyle}>Status</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Qty</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Value</th>
                <th style={{ ...thStyle, textAlign: "right" }}></th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ padding: 18, opacity: 0.75 }}>
                    Loading transfers…
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: 18, opacity: 0.75 }}>
                    {rows.length === 0 ? (
                      <>No transfers yet. Click <b>New Transfer</b> to start.</>
                    ) : (
                      <>No transfers match your current filters/search.</>
                    )}
                  </td>
                </tr>
              ) : (
                filtered.map((r) => {
                  const anyR: any = r;

                  const transferNo = String(anyR.transferNumber ?? anyR.transferNo ?? "—");
                  const reference = String(anyR.reference ?? "—");

                  const dateUtc =
                    anyR.transferDateUtc ??
                    anyR.createdAtUtc ??
                    anyR.createdAt ??
                    null;

                  const qty = safeNum(anyR.totalQuantity);
                  const value = typeof anyR.totalValue === "number" ? anyR.totalValue : null;

                  return (
                    <tr
                      key={r.id}
                      onClick={() => nav(`/inventory/stock-transfers/${r.id}`)} // ✅ fixed (kebab-case)
                      style={{ cursor: "pointer" }}
                      title="Open transfer"
                    >
                      <td style={tdStyle}>
                        <div style={{ fontWeight: 800 }}>{transferNo}</div>
                        <div style={{ fontSize: 12, opacity: 0.75, marginTop: 4 }}>{reference}</div>
                      </td>

                      <td style={tdStyle}>
                        {r.fromLocationName} → {r.toLocationName}
                      </td>

                      <td style={tdStyle}>
                        {dateUtc ? new Date(dateUtc).toLocaleString() : "—"}
                      </td>

                      <td style={tdStyle}>
                        <span style={statusBadge(r.status)}>{r.status}</span>
                      </td>

                      <td style={{ ...tdStyle, textAlign: "right", fontWeight: 800 }}>{qty}</td>

                      <td style={{ ...tdStyle, textAlign: "right" }}>
                        {value == null ? "—" : money(value)}
                      </td>

                      <td style={{ ...tdStyle, textAlign: "right" }}>
                        <button
                          style={secondaryBtnSm}
                          onClick={(e) => {
                            e.stopPropagation();
                            nav(`/inventory/stock-transfers/${r.id}`); // ✅ fixed (kebab-case)
                          }}
                        >
                          Open
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sticky Action Bar (GRN style) */}
      <div style={stickyBar}>
        <div style={{ opacity: 0.85 }}>
          <b>Tip:</b> Create Draft → Add Lines → Submit for approval → Post to update ledger.
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <button style={secondaryBtn} onClick={() => nav("/inventory/stock-transfers/approvals")}>
            Approval Inbox
          </button>
          <button style={primaryBtn} onClick={() => nav("/inventory/stock-transfers/new")}>
            + New Transfer
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- GRN Styles (Copied / Adapted) ---------------- */
const cardStyle: React.CSSProperties = {
  marginTop: 14,
  border: "1px solid rgba(0,0,0,0.10)",
  borderRadius: 12,
  padding: 14,
  background: "white",
};

const inputStyle = (invalid: boolean): React.CSSProperties => ({
  width: 260,
  padding: "10px 10px",
  borderRadius: 10,
  border: invalid ? "1px solid rgba(220, 38, 38, 0.9)" : "1px solid rgba(0,0,0,0.15)",
  outline: "none",
  background: "white",
});

const errorStyle: React.CSSProperties = {
  color: "rgba(10, 10, 10, 1)",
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
  padding: "10px",
  background: "rgba(0,0,0,0.03)",
  borderBottom: "1px solid rgba(0,0,0,0.10)",
  whiteSpace: "nowrap",
  color: "#334155", // slate-700
};

const tdStyle: React.CSSProperties = {
  padding: "10px",
  borderBottom: "1px solid rgba(0,0,0,0.06)",
  verticalAlign: "top",
  color: "#0f172a", // slate-900
};

const primaryBtn: React.CSSProperties = {
  padding: "10px 14px",
  borderRadius: 10,
  background : "black",
  color: "white",
  fontWeight: 700,
};

const secondaryBtn: React.CSSProperties = {
  padding: "10px 14px",
  borderRadius: 10,
  background: "white",
  color: "#0f172a", // 👈 IMPORTANT
  border: "1px solid rgba(0,0,0,0.15)",
  fontWeight: 700,
};

const secondaryBtnSm: React.CSSProperties = {
  ...secondaryBtn,
  padding: "8px 10px",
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

const kpiLabel: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 800,
  opacity: 0.7,
};

const kpiValue: React.CSSProperties = {
  marginTop: 6,
  fontSize: 22,
  fontWeight: 800,
};

const kpiValueSm: React.CSSProperties = {
  marginTop: 8,
  fontSize: 14,
  fontWeight: 800,
};

const kpiBox = (span: number): React.CSSProperties => ({
  gridColumn: `span ${span}`,
  border: "1px solid rgba(0,0,0,0.08)",
  borderRadius: 12,
  padding: 12,
  background: "rgba(0,0,0,0.02)",
});

const headerTitle: React.CSSProperties = {
  fontSize: 22,
  fontWeight: 700,
  color: "#0f172a", // slate-900
};

const headerSub: React.CSSProperties = {
  marginTop: 4,
  fontSize: 13,
  color: "#475569",
};
