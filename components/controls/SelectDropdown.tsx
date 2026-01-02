import { useEffect, useMemo, useRef, useState } from "react";

export type SelectOption<T = string> = {
  value: T;
  label: string;
  disabled?: boolean;
};

type Props<T> = {
  label?: string;
  value?: T | null;
  options: SelectOption<T>[];
  placeholder?: string;
  loading?: boolean;
  disabled?: boolean;
  clearable?: boolean;
  onChange: (value: T | null) => void;
};

export function SelectDropdown<T>({
  label,
  value,
  options,
  placeholder = "Select…",
  loading,
  disabled,
  clearable = true,
  onChange,
}: Props<T>) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const selected = options.find(o => o.value === value);

  const filtered = useMemo(() => {
    if (!q.trim()) return options;
    return options.filter(o =>
      o.label.toLowerCase().includes(q.toLowerCase())
    );
  }, [options, q]);

  return (
    <div ref={ref} style={{ position: "relative" }}>
      {label && <label style={labelStyle}>{label}</label>}

      <div
        style={inputStyle}
        onClick={() => !disabled && setOpen(o => !o)}
      >
        <span style={{ opacity: selected ? 1 : 0.6 }}>
          {selected?.label ?? placeholder}
        </span>

        {clearable && value && !disabled && (
          <span
            style={clearBtn}
            onClick={(e) => {
              e.stopPropagation();
              onChange(null);
            }}
          >
            ×
          </span>
        )}
      </div>

      {open && !disabled && (
        <div style={menuStyle}>
          <input
            autoFocus
            placeholder="Search…"
            value={q}
            onChange={e => setQ(e.target.value)}
            style={searchStyle}
          />

          {loading && <div style={hint}>Loading…</div>}

          {!loading && filtered.length === 0 && (
            <div style={hint}>No results</div>
          )}

          {!loading &&
            filtered.map(opt => (
              <div
                key={String(opt.value)}
                style={optionStyle(opt.value === value)}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                  setQ("");
                }}
              >
                {opt.label}
              </div>
            ))}
        </div>
      )}
    </div>
  );
}

/* ---------- styles (GRN compatible) ---------- */

const labelStyle: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 700,
  opacity: 0.75,
  marginBottom: 6,
  display: "block",
};

const inputStyle: React.CSSProperties = {
  padding: "10px 12px",
  borderRadius: 10,
  border: "1px solid rgba(0,0,0,0.15)",
  background: "white",
  cursor: "pointer",
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
};

const clearBtn: React.CSSProperties = {
  marginLeft: 8,
  opacity: 0.6,
  fontWeight: 700,
};

const menuStyle: React.CSSProperties = {
  position: "absolute",
  zIndex: 20,
  width: "100%",
  background: "white",
  border: "1px solid rgba(0,0,0,0.15)",
  borderRadius: 10,
  marginTop: 6,
  maxHeight: 260,
  overflow: "auto",
};

const searchStyle: React.CSSProperties = {
  width: "100%",
  padding: 8,
  borderBottom: "1px solid rgba(0,0,0,0.1)",
  outline: "none",
};

const optionStyle = (active: boolean): React.CSSProperties => ({
  padding: "10px 12px",
  cursor: "pointer",
  background: active ? "rgba(0,0,0,0.05)" : "white",
});

const hint: React.CSSProperties = {
  padding: 10,
  fontSize: 12,
  opacity: 0.7,
};
