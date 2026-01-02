import React, { createContext, useContext, useMemo, useState } from "react";

export type AppScope = {
  companyId: string | null;
  branchId: string | null;
  storeId: string | null;

  setCompanyId: (id: string | null) => void;
  setBranchId: (id: string | null) => void;
  setStoreId: (id: string | null) => void;
  
};

const AppContext = createContext<AppScope | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [companyId, setCompanyId] = useState<string | null>(localStorage.getItem("companyId"));
  const [branchId, setBranchId] = useState<string | null>(localStorage.getItem("branchId"));
  const [storeId, setStoreId] = useState<string | null>(localStorage.getItem("storeId"));

  // persist
  const api = useMemo<AppScope>(() => ({
    companyId,
    branchId,
    storeId,
    setCompanyId: (id) => { setCompanyId(id); id ? localStorage.setItem("companyId", id) : localStorage.removeItem("companyId"); },
    setBranchId: (id) => { setBranchId(id); id ? localStorage.setItem("branchId", id) : localStorage.removeItem("branchId"); },
    setStoreId: (id) => { setStoreId(id); id ? localStorage.setItem("storeId", id) : localStorage.removeItem("storeId"); },
  }), [companyId, branchId, storeId]);

  return <AppContext.Provider value={api}>{children}</AppContext.Provider>;
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppContext must be used inside <AppProvider>");
  return ctx;
}
