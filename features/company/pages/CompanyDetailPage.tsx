import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { companyApi } from "../api/companyApi";
import type { CompanyDto } from "../types";

export default function CompanyDetailPage() {
  const { companyId } = useParams<{ companyId: string }>();

  const [company, setCompany] = useState<CompanyDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!companyId) return;

    setLoading(true);
    companyApi
      .getCompany(companyId)
      .then(setCompany)
      .catch(e => setError(e?.message ?? "Failed to load company"))
      .finally(() => setLoading(false));
  }, [companyId]);

  if (!companyId) {
    return <div className="page">Invalid company</div>;
  }

  if (loading) {
    return <div className="page">Loading company…</div>;
  }

  if (error) {
    return (
      <div className="page">
        <div className="card border border-rose-200 bg-rose-50 text-rose-700 p-4">
          {error}
        </div>
      </div>
    );
  }

  if (!company) {
    return <div className="page">Company not found</div>;
  }

  return (
    <div className="page max-w-5xl mx-auto space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {company.legalName}
          </h1>
          <div className="text-sm text-slate-500">
            Company profile & configuration
          </div>
        </div>

        <span
          className={
            "px-3 py-1.5 rounded-full text-xs font-bold " +
            (company.status
              ? "bg-emerald-50 text-emerald-700"
              : "bg-slate-100 text-slate-500")
          }
        >
          {company.status ? "Active" : "Inactive"}
        </span>
      </div>

      {/* General Info */}
      <div className="card p-5">
        <div className="text-sm font-semibold text-slate-900 mb-3">
          General Information
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Info label="Display name" value={company.tradeName??"-"}/>
          <Info label="Legal name" value={company.legalName ?? "—"} />
          <Info label="Country" value={company.country ?? "—"} />
          <Info label="City" value={company.city ?? "—"} />
          <Info label="Currency" value={company.defaultCurrency ?? "—"} />
          <Info
            label="Created"
            value={
              company.createdAt
                ? new Date(company.createdAt).toLocaleDateString()
                : "—"
            }
          />
        </div>
      </div>

      {/* Technical (collapsed / admin-only later) */}
      <div className="card p-5 bg-slate-50">
        <div className="text-xs font-semibold text-slate-600 mb-2">
          Technical
        </div>
        <div className="text-xs text-slate-500">
          Company ID: <span className="font-mono">{company.id}</span>
        </div>
      </div>
    </div>
  );
}

function Info(props: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs font-semibold text-slate-500 mb-1">
        {props.label}
      </div>
      <div className="text-sm text-slate-900">
        {props.value}
      </div>
    </div>
  );
}
