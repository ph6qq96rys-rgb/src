export type GrnItemDto = {
  itemId: string;
  quantity: number;
  unitCost: number;
};

export type CreateGrnDto = {
  companyId: string;
  warehouseId: string;
  reference?: string | null;
  items: GrnItemDto[];
};

export type GrnDto = {
  id: string;
  grnNumber: string;
  receivedDate: string;
  isPosted: boolean;
};
export type GrnLineDraft = {
  inventoryItemId: string;
  itemName?: string;
  qty: number;
  unit: string;
  unitCost: number;
  expiryDate?: string | null;
  batchNo?: string | null;
};

export type GrnDraft = {
  locationId: string;
  supplierId?: string | null;
  receiptDate: string; // YYYY-MM-DD
  referenceNo?: string | null;
  notes?: string | null;
  lines: GrnLineDraft[];
};
