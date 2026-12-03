import { PaymentMethod, SaleDto } from '@inventory/shared-types';
import { formatMoney } from '@/lib/money';

const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  [PaymentMethod.CASH]: 'Cash',
  [PaymentMethod.CARD]: 'Card',
  [PaymentMethod.UPI]: 'UPI',
  [PaymentMethod.STORE_CREDIT]: 'Store Credit',
};

function formatDateTime(value: string): string {
  return new Date(value).toLocaleString();
}

/**
 * Print-only, ~80mm thermal-receipt-width rendering of a completed sale.
 * Hidden on screen (`hidden print:block`) so it only appears in the browser's
 * print output; the on-screen confirmation/receipt card should get
 * `print:hidden` wherever this is used alongside it, so the two views never
 * both show up on paper.
 */
export function PrintReceipt({
  sale,
  storeName = "Chaitanya’s Super Mart",
}: {
  sale: SaleDto;
  storeName?: string;
}) {
  return (
    <div className="hidden print:block">
      <div className="mx-auto font-mono text-[11px] leading-tight text-black" style={{ width: '80mm' }}>
        <div className="text-center">
          <p className="text-sm font-bold">{storeName}</p>
          <p>{sale.receiptNumber}</p>
          <p>{formatDateTime(sale.createdAt)}</p>
          <p>Cashier: {sale.cashierName}</p>
        </div>

        <div className="my-2 border-t border-dashed border-black" />

        {sale.lines.map((line) => (
          <div key={line.id} className="mb-1">
            <div>
              {line.productName}
              {line.hsnCode && <span className="text-[10px]"> (HSN {line.hsnCode})</span>}
            </div>
            <div className="flex justify-between">
              <span>
                {line.quantity} x {formatMoney(line.unitPrice)}
              </span>
              <span>{formatMoney(line.lineTotal)}</span>
            </div>
          </div>
        ))}

        <div className="my-2 border-t border-dashed border-black" />

        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>{formatMoney(sale.subtotal)}</span>
        </div>
        <div className="flex justify-between">
          <span>CGST</span>
          <span>{formatMoney(sale.cgstTotal)}</span>
        </div>
        <div className="flex justify-between">
          <span>SGST</span>
          <span>{formatMoney(sale.sgstTotal)}</span>
        </div>
        <div className="flex justify-between">
          <span>Discount</span>
          <span>-{formatMoney(sale.discountTotal)}</span>
        </div>
        <div className="flex justify-between font-bold">
          <span>Total</span>
          <span>{formatMoney(sale.grandTotal)}</span>
        </div>

        {sale.paymentMethod === PaymentMethod.CASH && (
          <>
            <div className="flex justify-between">
              <span>Cash tendered</span>
              <span>{formatMoney(sale.amountTendered ?? 0)}</span>
            </div>
            <div className="flex justify-between">
              <span>Change</span>
              <span>{formatMoney(sale.changeGiven ?? 0)}</span>
            </div>
          </>
        )}

        <div className="mt-2 border-t border-dashed border-black pt-2 text-center">
          <p>Payment: {PAYMENT_METHOD_LABELS[sale.paymentMethod]}</p>
          <p>Thank you, visit again!</p>
        </div>
      </div>
    </div>
  );
}
