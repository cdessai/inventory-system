import { PaymentMethod } from './enums';

export interface SalesSummaryRow {
  date: string;
  transactionCount: number;
  subtotal: string;
  taxTotal: string;
  cgstTotal: string;
  sgstTotal: string;
  discountTotal: string;
  grandTotal: string;
}

export interface SalesSummaryReport {
  from: string;
  to: string;
  rows: SalesSummaryRow[];
  byPaymentMethod: Record<PaymentMethod, string>;
}

export interface LowStockReportRow {
  productId: string;
  productName: string;
  sku: string;
  quantityOnHand: string;
  reorderThreshold: number;
  reorderQuantity: number;
  deficit: string;
}

export interface PurchaseHistoryRow {
  purchaseOrderId: string;
  poNumber: string;
  supplierName: string;
  status: string;
  orderedAt: string | null;
  receivedAt: string | null;
  totalOrdered: number;
  totalReceived: number;
  totalCost: string;
}

export interface TopProductRow {
  productId: string;
  productName: string;
  sku: string;
  quantitySold: number;
  revenue: string;
}
