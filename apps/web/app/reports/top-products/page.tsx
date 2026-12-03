import { TopProductRow } from '@inventory/shared-types';
import { serverApiFetch } from '@/lib/server-api';
import { formatMoney } from '@/lib/money';
import { Card } from '@/components/ui/card';
import { Table, Thead, Th, Tr, Td } from '@/components/ui/table';
import { Input, Label } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

const DEFAULT_LIMIT = 10;

export default async function TopProductsPage({
  searchParams,
}: {
  searchParams: { from?: string; to?: string; limit?: string };
}) {
  const params = new URLSearchParams();
  if (searchParams.from) params.set('from', searchParams.from);
  if (searchParams.to) params.set('to', searchParams.to);
  if (searchParams.limit) params.set('limit', searchParams.limit);

  const rows = await serverApiFetch<TopProductRow[]>(
    `/reports/top-products${params.toString() ? `?${params.toString()}` : ''}`,
  );

  const exportHref = `${process.env.NEXT_PUBLIC_API_URL}/reports/top-products/export${
    params.toString() ? `?${params.toString()}` : ''
  }`;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Top Products</h1>
        <p className="text-sm text-slate-500">Best-selling products by quantity sold.</p>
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
          <div className="w-28">
            <Label htmlFor="limit">Limit</Label>
            <Input
              type="number"
              id="limit"
              name="limit"
              min={1}
              defaultValue={searchParams.limit ?? String(DEFAULT_LIMIT)}
            />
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
          <Th>Rank</Th>
          <Th>Product</Th>
          <Th>SKU</Th>
          <Th>Quantity Sold</Th>
          <Th>Revenue</Th>
        </Thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                No data for this range
              </td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <Tr key={row.productId}>
                <Td>{index + 1}</Td>
                <Td>{row.productName}</Td>
                <Td>{row.sku}</Td>
                <Td>{row.quantitySold}</Td>
                <Td>{formatMoney(row.revenue)}</Td>
              </Tr>
            ))
          )}
        </tbody>
      </Table>
    </div>
  );
}
