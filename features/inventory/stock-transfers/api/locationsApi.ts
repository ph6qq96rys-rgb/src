import { http } from "../../../../api/http";

export type LocationLiteDto = {
  id: string;
  name: string;
  code?: string | null;
  branchName?: string | null; // optional if you have it
  active?: boolean;
};

const BASE = "/api/locations"; // adjust if yours differs

export const locationsApi = {
  list: (companyId: string) =>
    http
      .get<LocationLiteDto[]>(BASE, { params: { companyId, activeOnly: true } })
      .then((r) => r.data),
};
