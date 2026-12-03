import { LowStockReportRow } from '@inventory/shared-types';
import { serverApiFetch } from '@/lib/server-api';
import { StatCard } from '@/components/ui/card';
import { Table, Thead, Th, Tr, Td } from '@/components/ui/table';

const HIGH_DEFICIT_THRESHOLD = 20;

export default async function LowStockPage() {
  const rows = await serverApiFetch<LowStockReportRow[]>('/reports/low-stock');

  const sortedRows = [...rows].sort((a, b) => parseFloat(b.deficit) - parseFloat(a.deficit));

  const exportHref = `${process.env.NEXT_PUBLIC_API_URL}/reports/low-stock/export`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Low Stock</h1>
          <p className="text-sm text-slate-500">Items at or below their reorder threshold.</p>
        </div>
        <a
          href={exportHref}
          className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          Export CSV
        </a>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard
          label="Low Stock Items"
          value={sortedRows.length}
          tone={sortedRows.length > 0 ? 'danger' : 'default'}
        />
      </div>

      <Table>
        <Thead>
          <Th>Product</Th>
          <Th>SKU</Th>
          <Th>On Hand</Th>
          <Th>Reorder Threshold</Th>
          <Th>Deficit</Th>
        </Thead>
        <tbody>
          {sortedRows.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                No data for this range
              </td>
            </tr>
          ) : (
            sortedRows.map((row) => {
              const deficit = parseFloat(row.deficit);
              return (
                <Tr key={row.productId}>
                  <Td>{row.productName}</Td>
                  <Td>{row.sku}</Td>
                  <Td>{row.quantityOnHand}</Td>
                  <Td>{row.reorderThreshold}</Td>
                  <Td
                    className={
                      deficit > HIGH_DEFICIT_THRESHOLD
                        ? 'font-semibold text-red-600'
                        : deficit > 0
                          ? 'text-amber-600'
                          : ''
                    }
                  >
                    {row.deficit}
                  </Td>
                </Tr>
              );
            })
          )}
        </tbody>
      </Table>
    </div>
  );
}
