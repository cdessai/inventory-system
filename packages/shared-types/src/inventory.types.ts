import { StockMovementType } from './enums';

export interface InventoryDto {
  productId: string;
  productName: string;
  sku: string;
  quantityOnHand: string;
  reorderThreshold: number;
  reorderQuantity: number;
  updatedAt: string;
}

export interface AdjustStockDto {
  productId: string;
  delta: number;
  reason: string;
}

export interface UpdateThresholdsDto {
  reorderThreshold?: number;
  reorderQuantity?: number;
}

export interface StockMovementDto {
  id: string;
  productId: string;
  productName: string;
  type: StockMovementType;
  quantityDelta: string;
  quantityAfter: string;
  referenceType: string;
  referenceId: string | null;
  userId: string | null;
  batchId: string | null;
  notes: string | null;
  createdAt: string;
}

export interface ProductBatchDto {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  batchNumber: string | null;
  expiryDate: string | null;
  quantityOnHand: string;
  receivedAt: string;
  purchaseOrderLineId: string | null;
}

export interface ExpiringBatchDto extends ProductBatchDto {
  daysUntilExpiry: number;
}
