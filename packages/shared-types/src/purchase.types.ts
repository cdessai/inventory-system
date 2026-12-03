import { PurchaseOrderStatus } from './enums';

export interface PurchaseOrderLineDto {
  id: string;
  productId: string;
  productName: string;
  quantityOrdered: string;
  quantityReceived: string;
  unitCost: string;
}

export interface PurchaseOrderDto {
  id: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  status: PurchaseOrderStatus;
  orderedAt: string | null;
  expectedAt: string | null;
  receivedAt: string | null;
  createdById: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  lines: PurchaseOrderLineDto[];
}

export interface CreatePurchaseOrderLineDto {
  productId: string;
  quantityOrdered: number;
  unitCost: number;
}

export interface CreatePurchaseOrderDto {
  supplierId: string;
  expectedAt?: string;
  notes?: string;
  lines: CreatePurchaseOrderLineDto[];
}

export interface UpdatePurchaseOrderDto {
  expectedAt?: string;
  notes?: string;
  lines?: CreatePurchaseOrderLineDto[];
}

export interface ReceivePurchaseOrderLineDto {
  purchaseOrderLineId: string;
  quantityReceived: number;
  batchNumber?: string;
  expiryDate?: string;
}

export interface ReceivePurchaseOrderDto {
  lines: ReceivePurchaseOrderLineDto[];
}
