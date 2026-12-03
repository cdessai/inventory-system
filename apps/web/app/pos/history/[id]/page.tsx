import Link from 'next/link';
import { PaymentMethod, SaleDto } from '@inventory/shared-types';
import { serverApiFetch } from '@/lib/server-api';
import { formatMoney } from '@/lib/money';
import { Card } from '@/components/ui/card';
import { Table, Thead, Th, Tr, Td } from '@/components/ui/table';
import { PrintReceipt } from '@/components/pos/print-receipt';
import { PrintButton } from '@/components/pos/print-button';

function formatDateTime(value: string): string {
  return new Date(value).toLocaleString();
}

function formatEnumLabel(value: string): string {
  return value
    .split('_')
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(' ');
}

export default async function ReceiptDetailPage({ params }: { params: { id: string } }) {
  let sale: SaleDto | null = null;
  let loadError: string | null = null;
  try {
    sale = await serverApiFetch<SaleDto>(`/sales/${params.id}`);
  } catch (err) {
    loadError = err instanceof Error ? err.message : 'Failed to load this sale.';
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between print:hidden">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Receipt</h1>
          <p className="text-sm text-slate-500">
            <Link href="/pos/history" className="text-emerald-700 hover:underline">
              ← Back to My Sales
            </Link>
          </p>
        </div>
        {sale && <PrintButton />}
      </div>

      {loadError || !sale ? (
        <Card>
          <p className="text-sm text-red-600">{loadError ?? 'Sale not found.'}</p>
        </Card>
      ) : (
        <div className="mx-auto w-full max-w-xl print:hidden">
          <Card className="flex flex-col gap-4">
            <div className="text-center">
              <p className="text-sm text-slate-500">Receipt</p>
              <h2 className="text-2xl font-semibold text-slate-900">{sale.receiptNumber}</h2>
              <p className="text-sm text-slate-500">{formatDateTime(sale.createdAt)}</p>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Cashier</span>
              <span>{sale.cashierName}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Status</span>
              <span>{formatEnumLabel(sale.status)}</span>
            </div>

            <Table>
              <Thead>
                <Th>Product</Th>
                <Th>HSN</Th>
                <Th>Qty</Th>
                <Th>Unit Price</Th>
                <Th>Line Total</Th>
              </Thead>
              <tbody>
                {sale.lines.map((line) => (
                  <Tr key={line.id}>
                    <Td>{line.productName}</Td>
                    <Td>{line.hsnCode ?? '—'}</Td>
                    <Td>{line.quantity}</Td>
                    <Td>{formatMoney(line.unitPrice)}</Td>
                    <Td>{formatMoney(line.lineTotal)}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>

            <div className="space-y-1 border-t border-slate-200 pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Subtotal</span>
                <span>{formatMoney(sale.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">CGST</span>
                <span>{formatMoney(sale.cgstTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">SGST</span>
                <span>{formatMoney(sale.sgstTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Discount</span>
                <span>-{formatMoney(sale.discountTotal)}</span>
              </div>
              <div className="flex justify-between text-base font-semibold text-slate-900">
                <span>Grand Total</span>
                <span>{formatMoney(sale.grandTotal)}</span>
              </div>
              <div className="flex justify-between pt-2">
                <span className="text-slate-500">Payment Method</span>
                <span>{formatEnumLabel(sale.paymentMethod)}</span>
              </div>
              {sale.paymentMethod === PaymentMethod.CASH && (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Tendered</span>
                    <span>{formatMoney(sale.amountTendered ?? '0')}</span>
                  </div>
                  <div className="flex justify-between font-medium">
                    <span className="text-slate-500">Change Given</span>
                    <span>{formatMoney(sale.changeGiven ?? '0')}</span>
                  </div>
                </>
              )}
            </div>

            <p className="border-t border-slate-200 pt-4 text-center text-sm text-slate-500">
              Thank you, visit again!
            </p>
          </Card>
        </div>
      )}

      {sale && <PrintReceipt sale={sale} />}
    </div>
  );
}
