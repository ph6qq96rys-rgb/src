import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { stockLocationsApi } from "../api/stockLocationsApi";
import type { StockLocationDto, StockLocationFilter } from "../types";

export function useStockLocations(filter: StockLocationFilter | null) {
  const [items, setItems] = useState<StockLocationDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<any>(null);

  // Used to prevent race conditions
  const requestId = useRef(0);

  // Stable dependency key (explicit fields, predictable)
  const depKey = useMemo(
    () =>
      filter
        ? `${filter.companyId}|${filter.branchId ?? ""}|${filter.q ?? ""}|${filter.activeOnly ?? ""}`
        : "no-filter",
    [filter]
  );

  const refresh = useCallback(async () => {
    // ⛔ Guard: companyId is mandatory
    if (!filter?.companyId) {
      setItems([]);
      return;
    }

    const currentRequest = ++requestId.current;

    setLoading(true);
    setError(null);

    try {
      const data = await stockLocationsApi.list(filter);

      // Ignore stale responses
      if (currentRequest === requestId.current) {
        setItems(data ?? []);
      }
    } catch (e) {
      if (currentRequest === requestId.current) {
        setError(e);
      }
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }, [filter]);

  useEffect(() => {
    refresh();
  }, [depKey, refresh]);

  return {
    items,
    loading,
    error,
    refresh,
    hasCompany: !!filter?.companyId,
  };
}
