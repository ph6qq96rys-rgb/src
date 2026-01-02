import type { GrnDraft } from "../types/grn";
import {http} from "../../../../api/http"

export type GrnDto = {
  id: string;
  grnNumber: string;
  status: "Draft" | "Posted" | string;
  receiptDate: string;
  locationId: string;
  supplierId?: string | null;
  referenceNo?: string | null;
  notes?: string | null;
  total?: number;
};

export type ApiResult<T> = {
  items?: T;
  data?: T;
  result?: T;
};

function unwrap<T>(resData: any): T {
  // Supports these common shapes:
  // 1) T
  // 2) { data: T }
  // 3) { result: T }
  // 4) { items: T }
  if (resData?.data !== undefined) return resData.data as T;
  if (resData?.result !== undefined) return resData.result as T;
  if (resData?.items !== undefined) return resData.items as T;
  return resData as T;
}

export const grnApi = {
  // POST /api/grns/drafts   (Draft save)
  async createDraft(payload: GrnDraft): Promise<GrnDto> {
    const res = await http.post("/grns/drafts", payload);
    return unwrap<GrnDto>(res.data);
  },

  // POST /api/grns/post     (Post directly from payload)
  // If your backend posts by id instead, see the overload below.
  async post(payload: GrnDraft): Promise<GrnDto> {
    const res = await http.post("/grns/post", payload);
    return unwrap<GrnDto>(res.data);
  },

  // Optional: POST /api/grns/{id}/post (post an existing draft)
  async postById(grnId: string): Promise<GrnDto> {
    const res = await http.post(`/grns/${encodeURIComponent(grnId)}/post`);
    return unwrap<GrnDto>(res.data);
  },

  // Optional: GET /api/grns/{id}
  async getById(grnId: string): Promise<GrnDto> {
    const res = await http.get(`/grns/${encodeURIComponent(grnId)}`);
    return unwrap<GrnDto>(res.data);
  },

  // Optional: GET /api/grns (list)
  async list(params?: { page?: number; pageSize?: number; status?: string; q?: string }) {
    const res = await http.get("/grns", { params });
    return unwrap<GrnDto[]>(res.data);
  },
};
