import { PaymentMethod, SaleStatus } from './enums';

export interface SaleLineDto {
  id: string;
  productId: string;
  productName: string;
  hsnCode: string | null;
  quantity: string;
  unitPrice: string;
  lineDiscount: string;
  lineTotal: string;
  cgstAmount: string;
  sgstAmount: string;
}

export interface SaleDto {
  id: string;
  receiptNumber: string;
  cashierId: string;
  cashierName: string;
  status: SaleStatus;
  subtotal: string;
  taxTotal: string;
  cgstTotal: string;
  sgstTotal: string;
  discountTotal: string;
  grandTotal: string;
  paymentMethod: PaymentMethod;
  amountTendered: string | null;
  changeGiven: string | null;
  createdAt: string;
  lines: SaleLineDto[];
}

export interface CreateSaleLineDto {
  productId: string;
  quantity: number;
  lineDiscount?: number;
}

export interface CreateSaleDto {
  lines: CreateSaleLineDto[];
  paymentMethod: PaymentMethod;
  amountTendered?: number;
  discountTotal?: number;
}

export interface RefundSaleDto {
  lineIds?: string[];
  reason: string;
}
