export type StockTransferStatus =
  | "Draft"
  | "Submitted"
  | "Approved"
  | "Rejected"
  | "Posted"
  | "Reversed";

export type StockTransferListDto = {
  id: string; // internal, not shown in UI
  transferNumber: string;
  transferDateUtc: string;
  status: StockTransferStatus;
  reference?: string | null;

  fromLocationName: string;
  toLocationName: string;

  totalQuantity: number;
  totalValue?: number | null;
};

export type StockTransferLineDto = {
  id: string; // internal, not shown
  itemCode: string; // SKU/Code
  itemName: string;
  uom: string;
  quantity: number;

  avgUnitCost?: number | null;
  lineValue?: number | null;
};

export type StockTransferDetailDto = {
  id: string; // internal, not shown

  transferNumber: string;
  transferDateUtc: string;
  status: StockTransferStatus;
  reference?: string | null;

  fromLocationName: string;
  toLocationName: string;
  fromLocationId:string,
  toLocationId:string,

  totalQuantity: number;
  totalValue?: number | null;

  // audit
  submittedBy?: string | null;
  submittedAtUtc?: string | null;

  approvedBy?: string | null;
  approvedAtUtc?: string | null;

  postedBy?: string | null;
  postedAtUtc?: string | null;

  rejectedBy?: string | null;
  rejectedAtUtc?: string | null;
  rejectionReason?: string | null;

  items: StockTransferLineDto[];
};

export type BranchOptionDto = {
  code: string;
  name: string;
};

export type ItemOptionDto = {
  code: string;
  name: string;
  baseUom: string;
};

export type CreateStockTransferRequest = {
  companyId: string;
  fromLocationCode?: string; // default "HQ"
  toLocationCode: string;
  reference?: string | null;
  transferDateUtc?: string | null;
  items: { itemCode: string; quantity: number }[];
};
export type UpdateStockTransferRequest = {
  companyId: string;
  fromLocationCode?: string; // default "HQ"
  toLocationCode: string;
  reference?: string | null;
  transferDate?: string | null;
  items: { itemCode: string; quantity: number }[];
};