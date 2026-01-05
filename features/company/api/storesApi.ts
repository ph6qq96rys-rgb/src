import { http } from "../../../api/http";

export type StoreDto = { id: string; name: string; code?: string | null; branchId: string };

export const storesApi = {
  async list(companyId: string, branchId: string): Promise<StoreDto[]> {
    const res = await http.get(`/companies/${companyId}/branches/${branchId}/stores`);
    return res.data ?? [];
  },
  async create(companyId: string, branchId: string, dto: { name: string; code?: string | null }): Promise<StoreDto> {
    const res = await http.post(`/companies/${companyId}/branches/${branchId}/stores`, dto);
    return res.data;
  },
};
