export enum Role {
  ADMIN = 'ADMIN',
  MANAGER = 'MANAGER',
  CASHIER = 'CASHIER',
}

export enum UnitOfMeasure {
  EACH = 'EACH',
  KG = 'KG',
  GRAM = 'GRAM',
  LITRE = 'LITRE',
  ML = 'ML',
  PACK = 'PACK',
  BOX = 'BOX',
  DOZEN = 'DOZEN',
}

export enum PurchaseOrderStatus {
  DRAFT = 'DRAFT',
  ORDERED = 'ORDERED',
  PARTIALLY_RECEIVED = 'PARTIALLY_RECEIVED',
  RECEIVED = 'RECEIVED',
  CANCELLED = 'CANCELLED',
}

export enum SaleStatus {
  COMPLETED = 'COMPLETED',
  REFUNDED = 'REFUNDED',
  VOIDED = 'VOIDED',
}

export enum PaymentMethod {
  CASH = 'CASH',
  CARD = 'CARD',
  UPI = 'UPI',
  STORE_CREDIT = 'STORE_CREDIT',
}

export enum StockMovementType {
  PURCHASE_RECEIPT = 'PURCHASE_RECEIPT',
  SALE = 'SALE',
  ADJUSTMENT_IN = 'ADJUSTMENT_IN',
  ADJUSTMENT_OUT = 'ADJUSTMENT_OUT',
  RETURN_IN = 'RETURN_IN',
  RETURN_OUT = 'RETURN_OUT',
}

// The four GST slabs used for grocery retail. A product's `taxRate` must be
// one of these — intra-state sales split it evenly into CGST + SGST at
// checkout (no IGST: this system has no inter-state/billing-address concept).
export const GST_SLABS = [0, 5, 18, 40] as const;
export type GstSlab = (typeof GST_SLABS)[number];

export const GST_SLAB_LABELS: Record<GstSlab, string> = {
  0: '0% — Exempt (fresh produce, loose staples, eggs)',
  5: '5% — Standard (packaged staples, dairy, tea/spices)',
  18: '18% — Processed/Luxury',
  40: '40% — Sin goods (aerated drinks)',
};
