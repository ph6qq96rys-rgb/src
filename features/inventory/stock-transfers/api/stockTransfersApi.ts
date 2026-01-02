import { http } from "../../../../api/http";
import type {
  StockTransferListDto,
  StockTransferDetailDto,
  StockTransferStatus,
  UpdateStockTransferRequest,
  CreateStockTransferRequest, // if you have both, keep; otherwise remove one
} from "../types";

export const stockTransfersApi = {
  list: (companyId: string, status?: StockTransferStatus | null) =>
    http
      .get<StockTransferListDto[]>("/stock-transfers", {
        params: { companyId, status: status ?? undefined },
      })
      .then((r) => r.data),

  get: (id: string) =>
    http.get<StockTransferDetailDto>(`/stock-transfers/${id}`).then((r) => r.data),

  create: (payload: CreateStockTransferRequest) =>
    http.post<string>(`/api/stock-transfers`, payload).then((r) => r.data),

  // Workflow actions (keep if your backend supports them)
  submit: (id: string) =>
    http.post<void>(`/api/stock-transfers/${id}/submit`, {}).then((r) => r.data),

  approve: (id: string) =>
    http.post<void>(`/stock-transfers/${id}/approve`, {}).then((r) => r.data),

  reject: (id: string, reason: string) =>
    http.post<void>(`/stock-transfers/${id}/reject`, { reason }).then((r) => r.data),

  post: (id: string) =>
    http.post<void>(`/stock-transfers/${id}/post`, {}).then((r) => r.data),

  // ✅ FIX: update must use the SAME base route as the controller you’re using everywhere else
  update: (id: string, dto: UpdateStockTransferRequest) =>
    http.put<void>(`/stock-transfers/${id}`, dto).then((r) => r.data),

  // ✅ COMPLETE: cancel endpoint (if your backend uses /cancel)
  cancel: (id: string, reason?: string) =>
    http.post<void>(`/stock-transfers/${id}/cancel`, { reason }).then((r) => r.data),
};
