import { http } from "../../../../api/http";
import type {
  InventoryItemDto,
  CreateInventoryItemDto,
  UpdateInventoryItemDto,
  CategoryDto,
  UomDto,
  ItemTypeDto,
} from "../types";

function base(companyId: string) {
  return `/companies/${companyId}/inventory-master`;
}

export const inventoryItemsApi = {
  // =========================
  // ITEMS
  // =========================
  list(companyId: string, q?: string) {
    const url = q
      ? `${base(companyId)}/items?q=${encodeURIComponent(q)}`
      : `${base(companyId)}/items`;

    return http.get<InventoryItemDto[]>(url);
  },

  getById(companyId: string, id: string) {
    return http.get<InventoryItemDto>(`${base(companyId)}/items/${id}`);
  },

  create(companyId: string, dto: CreateInventoryItemDto) {
    return http.post<string>(`${base(companyId)}/items`, dto);
  },

  update(companyId: string, id: string, dto: UpdateInventoryItemDto) {
    return http.put<void>(`${base(companyId)}/items/${id}`, dto);
  },

  // ✅ used by InventoryItemsPage.tsx
  setActive(companyId: string, id: string, isActive: boolean) {
    // Recommended dedicated endpoint:
    return http.put<void>(`/companies/${companyId}/inventory/items/${id}/active`, { isActive });

    // If you don't want a new endpoint, use this instead:
    // return http.put<void>(`${base(companyId)}/items/${id}`, { isActive });
  },
setDeactivate(companyId: string, id: string, isActive: boolean) {
    // Recommended dedicated endpoint:
    return http.put<void>(`/companies/${companyId}/inventory/items/${id}/deactivate`, { isActive });

    // If you don't want a new endpoint, use this instead:
    // return http.put<void>(`${base(companyId)}/items/${id}`, { isActive });
  },

  // =========================
  // CATEGORIES
  // =========================
  getCategories(companyId: string, q?: string) {
    const url = q
      ? `${base(companyId)}/categories?q=${encodeURIComponent(q)}`
      : `${base(companyId)}/categories`;

    return http.get<CategoryDto[]>(url);
  },

  createCategory(companyId: string, dto: { name: string; description?: string | null }) {
    return http.post<string>(`${base(companyId)}/categories`, dto);
  },

  updateCategory(companyId: string, id: string, dto: { name?: string; description?: string | null; isActive?: boolean | null }) {
    return http.put<void>(`${base(companyId)}/categories/${id}`, dto);
  },

  deleteCategory(companyId: string, id: string) {
    return http.delete<void>(`${base(companyId)}/categories/${id}`);
  },

  // =========================
  // UOMS
  // =========================
  getUoms(companyId: string, q?: string) {
    const url = q
      ? `${base(companyId)}/uoms?q=${encodeURIComponent(q)}`
      : `${base(companyId)}/uoms`;

    return http.get<UomDto[]>(url);
  },

  createUom(companyId: string, dto: { name: string; symbol?: string | null; isBase?: boolean }) {
    return http.post<string>(`${base(companyId)}/uoms`, dto);
  },

  updateUom(companyId: string, id: string, dto: { name?: string; symbol?: string | null; isBase?: boolean }) {
    return http.put<void>(`${base(companyId)}/uoms/${id}`, dto);
  },

  deleteUom(companyId: string, id: string) {
    return http.delete<void>(`${base(companyId)}/uoms/${id}`);
  },

  // =========================
  // ITEM TYPES (optional)
  // =========================
  getItemTypes(companyId: string, q?: string) {
    const url = q
      ? `${base(companyId)}/item-types?q=${encodeURIComponent(q)}`
      : `${base(companyId)}/item-types`;

    return http.get<ItemTypeDto[]>(url);
  },

  createItemType(companyId: string, dto: { name: string; description?: string | null }) {
    return http.post<string>(`${base(companyId)}/item-types`, dto);
  },
};
