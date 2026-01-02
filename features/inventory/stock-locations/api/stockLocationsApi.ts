import { http } from "../../../../api/http";
import type {
  StockLocationDto,
  StockLocationFilter,
  CreateStockLocationDto,
  UpdateStockLocationDto,
} from "../types";

const base = import.meta.env.VITE_API_BASE_URL ?? "";

function buildQuery(filter: StockLocationFilter) {
  const p = new URLSearchParams();
  p.set("companyId", filter.companyId);
  if (filter.branchId) p.set("branchId", filter.branchId);
  if (filter.q) p.set("q", filter.q);
  if (filter.activeOnly) p.set("activeOnly", "true");
  const qs = p.toString();
  return qs ? `?${qs}` : "";
}

export const stockLocationsApi = {
  list: async (filter: StockLocationFilter): Promise<StockLocationDto[]> => {
    const res = await http.get<StockLocationDto[]>(
      `${base}/inventory/stock-locations${buildQuery(filter)}`
    );
    return res.data;
  },

  create: async (dto: CreateStockLocationDto): Promise<StockLocationDto> => {
    const res = await http.post<StockLocationDto>(
      `${base}/inventory/stock-locations`,
      dto
    );
    return res.data;
  },

  update: async (id: string, dto: UpdateStockLocationDto): Promise<StockLocationDto> => {
    const res = await http.put<StockLocationDto>(
      `${base}/inventory/stock-locations/${id}`,
      dto
    );
    return res.data;
  },

  setActive: async (id: string, isActive: boolean): Promise<void> => {
    await http.put(
      `${base}/inventory/stock-locations/${id}/active`,
      { isActive }
    );
  },
};
