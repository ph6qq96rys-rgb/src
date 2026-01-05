import { http } from "../../../api/http";

export type BranchDto = { id: string; name: string; code?: string | null };

export const branchesApi = {
  async list(companyId: string): Promise<BranchDto[]> {
    const res = await http.get(`onboarding/companies/${companyId}/branches`);
    return res.data ?? [];
  },
  async create(companyId: string, dto: { name: string; code?: string | null }): Promise<BranchDto> {
    const res = await http.post(`onboarding/companies/${companyId}/branches`, dto);
    return res.data;
  },
};
