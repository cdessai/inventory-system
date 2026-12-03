import Link from 'next/link';
import { SaleDto } from '@inventory/shared-types';
import { getCurrentUser } from '@/lib/auth';
import { serverApiFetch } from '@/lib/server-api';
import { formatMoney } from '@/lib/money';
import { Card } from '@/components/ui/card';
import { Table, Thead, Th, Tr, Td } from '@/components/ui/table';

function formatDateTime(value: string): string {
  return new Date(value).toLocaleString();
}

function formatEnumLabel(value: string): string {
  return value
    .split('_')
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(' ');
}

export default async function PosHistoryPage() {
  const user = await getCurrentUser();

  // `GET /sales?cashierId=` is scoped ADMIN/MANAGER-only as originally
  // written; a backend follow-up is patching it to also allow a CASHIER to
  // fetch their own sales this way. This page assumes that works — an
  // ApiError/403 here is a known backend gap, not something to work around
  // client-side.
  let sales: SaleDto[] = [];
  let loadError: string | null = null;
  if (user) {
    try {
      sales = await serverApiFetch<SaleDto[]>(`/sales?cashierId=${user.id}`);
    } catch (err) {
      loadError = err instanceof Error ? err.message : 'Failed to load sales history.';
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">My Sales</h1>
        <p className="text-sm text-slate-500">Your most recent transactions.</p>
      </div>

      {loadError ? (
        <Card>
          <p className="text-sm text-red-600">{loadError}</p>
        </Card>
      ) : (
        <Table>
          <Thead>
            <Th>Receipt #</Th>
            <Th>Date</Th>
            <Th>Grand Total</Th>
            <Th>Payment Method</Th>
            <Th>Status</Th>
          </Thead>
          <tbody>
            {sales.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                  No sales yet.
                </td>
              </tr>
            ) : (
              sales.map((sale) => (
                <Tr key={sale.id}>
                  <Td>
                    <Link
                      href={`/pos/history/${sale.id}`}
                      className="font-medium text-emerald-700 hover:underline"
                    >
                      {sale.receiptNumber}
                    </Link>
                  </Td>
                  <Td>{formatDateTime(sale.createdAt)}</Td>
                  <Td>{formatMoney(sale.grandTotal)}</Td>
                  <Td>{formatEnumLabel(sale.paymentMethod)}</Td>
                  <Td>{formatEnumLabel(sale.status)}</Td>
                </Tr>
              ))
            )}
          </tbody>
        </Table>
      )}
    </div>
  );
}
