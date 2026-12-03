import { PurchaseHistoryRow, SupplierDto } from '@inventory/shared-types';
import { serverApiFetch } from '@/lib/server-api';
import { formatMoney } from '@/lib/money';
import { Card } from '@/components/ui/card';
import { Table, Thead, Th, Tr, Td } from '@/components/ui/table';
import { Input, Label, Select } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

function formatDate(value: string | null): string {
  return value ? new Date(value).toLocaleDateString() : '—';
}

export default async function PurchaseHistoryPage({
  searchParams,
}: {
  searchParams: { from?: string; to?: string; supplierId?: string };
}) {
  const params = new URLSearchParams();
  if (searchParams.from) params.set('from', searchParams.from);
  if (searchParams.to) params.set('to', searchParams.to);
  if (searchParams.supplierId) params.set('supplierId', searchParams.supplierId);

  const [rows, suppliers] = await Promise.all([
    serverApiFetch<PurchaseHistoryRow[]>(
      `/reports/purchase-history${params.toString() ? `?${params.toString()}` : ''}`,
    ),
    serverApiFetch<SupplierDto[]>('/suppliers'),
  ]);

  const exportHref = `${process.env.NEXT_PUBLIC_API_URL}/reports/purchase-history/export${
    params.toString() ? `?${params.toString()}` : ''
  }`;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Purchase History</h1>
        <p className="text-sm text-slate-500">Purchase orders and their receiving status.</p>
      </div>

      <Card>
        <form method="get" className="flex flex-wrap items-end gap-4">
          <div className="w-40">
            <Label htmlFor="from">From</Label>
            <Input type="date" id="from" name="from" defaultValue={searchParams.from ?? ''} />
          </div>
          <div className="w-40">
            <Label htmlFor="to">To</Label>
            <Input type="date" id="to" name="to" defaultValue={searchParams.to ?? ''} />
          </div>
          <div className="w-56">
            <Label htmlFor="supplierId">Supplier</Label>
            <Select id="supplierId" name="supplierId" defaultValue={searchParams.supplierId ?? ''}>
              <option value="">All suppliers</option>
              {suppliers.map((supplier) => (
                <option key={supplier.id} value={supplier.id}>
                  {supplier.name}
                </option>
              ))}
            </Select>
          </div>
          <Button type="submit">Apply</Button>
          <a
            href={exportHref}
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Export CSV
          </a>
        </form>
      </Card>

      <Table>
        <Thead>
          <Th>PO Number</Th>
          <Th>Supplier</Th>
          <Th>Status</Th>
          <Th>Ordered</Th>
          <Th>Received</Th>
          <Th>Qty Ordered</Th>
          <Th>Qty Received</Th>
          <Th>Total Cost</Th>
        </Thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={8} className="px-4 py-6 text-center text-slate-500">
                No data for this range
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <Tr key={row.purchaseOrderId}>
                <Td>{row.poNumber}</Td>
                <Td>{row.supplierName}</Td>
                <Td>{row.status}</Td>
                <Td>{formatDate(row.orderedAt)}</Td>
                <Td>{formatDate(row.receivedAt)}</Td>
                <Td>{row.totalOrdered}</Td>
                <Td>{row.totalReceived}</Td>
                <Td>{formatMoney(row.totalCost)}</Td>
              </Tr>
            ))
          )}
        </tbody>
      </Table>
    </div>
  );
}
