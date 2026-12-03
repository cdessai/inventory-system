import { SalesSummaryReport } from '@inventory/shared-types';
import { serverApiFetch } from '@/lib/server-api';
import { formatMoney } from '@/lib/money';
import { Card, StatCard } from '@/components/ui/card';
import { Table, Thead, Th, Tr, Td } from '@/components/ui/table';
import { Input, Label } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString();
}

function formatPaymentMethodLabel(method: string): string {
  return method
    .split('_')
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(' ');
}

export default async function SalesSummaryPage({
  searchParams,
}: {
  searchParams: { from?: string; to?: string };
}) {
  const params = new URLSearchParams();
  if (searchParams.from) params.set('from', searchParams.from);
  if (searchParams.to) params.set('to', searchParams.to);

  const report = await serverApiFetch<SalesSummaryReport>(
    `/reports/sales-summary${params.toString() ? `?${params.toString()}` : ''}`,
  );

  const exportHref = `${process.env.NEXT_PUBLIC_API_URL}/reports/sales-summary/export${
    params.toString() ? `?${params.toString()}` : ''
  }`;

  const totalTransactions = report.rows.reduce((sum, row) => sum + row.transactionCount, 0);
  const totalRevenue = report.rows.reduce((sum, row) => sum + parseFloat(row.grandTotal), 0);
  const paymentMethodEntries = Object.entries(report.byPaymentMethod ?? {});

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Sales Summary</h1>
        <p className="text-sm text-slate-500">
          {formatDate(report.from)} – {formatDate(report.to)}
        </p>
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
          <Button type="submit">Apply</Button>
          <a
            href={exportHref}
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Export CSV
          </a>
        </form>
      </Card>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Total Transactions" value={totalTransactions} />
        <StatCard label="Total Revenue" value={formatMoney(totalRevenue)} />
        {paymentMethodEntries.map(([method, amount]) => (
          <StatCard
            key={method}
            label={formatPaymentMethodLabel(method)}
            value={formatMoney(amount)}
          />
        ))}
      </div>

      <Table>
        <Thead>
          <Th>Date</Th>
          <Th>Transactions</Th>
          <Th>Subtotal</Th>
          <Th>Tax</Th>
          <Th>CGST</Th>
          <Th>SGST</Th>
          <Th>Discount</Th>
          <Th>Grand Total</Th>
        </Thead>
        <tbody>
          {report.rows.length === 0 ? (
            <tr>
              <td colSpan={8} className="px-4 py-6 text-center text-slate-500">
                No data for this range
              </td>
            </tr>
          ) : (
            report.rows.map((row) => (
              <Tr key={row.date}>
                <Td>{formatDate(row.date)}</Td>
                <Td>{row.transactionCount}</Td>
                <Td>{formatMoney(row.subtotal)}</Td>
                <Td>{formatMoney(row.taxTotal)}</Td>
                <Td>{formatMoney(row.cgstTotal)}</Td>
                <Td>{formatMoney(row.sgstTotal)}</Td>
                <Td>{formatMoney(row.discountTotal)}</Td>
                <Td>{formatMoney(row.grandTotal)}</Td>
              </Tr>
            ))
          )}
        </tbody>
      </Table>
    </div>
  );
}
