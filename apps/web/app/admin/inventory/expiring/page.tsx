import { ExpiringBatchDto, ProductDto } from '@inventory/shared-types';
import { serverApiFetch } from '@/lib/server-api';
import { Table, Thead, Th, Tr, Td } from '@/components/ui/table';
import { Input, Select } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

interface PaginatedResult<T> {
  data: T[];
}

const DEFAULT_WITHIN_DAYS = 7;
const CRITICAL_THRESHOLD_DAYS = 3;
const WARNING_THRESHOLD_DAYS = 7;

export default async function ExpiringBatchesPage({
  searchParams,
}: {
  searchParams: { withinDays?: string; productId?: string };
}) {
  const withinDays = searchParams.withinDays ?? String(DEFAULT_WITHIN_DAYS);
  const productId = searchParams.productId ?? '';

  const params = new URLSearchParams();
  params.set('withinDays', withinDays);
  if (productId) params.set('productId', productId);

  const [batches, productsResult] = await Promise.all([
    serverApiFetch<ExpiringBatchDto[]>(`/inventory/expiring?${params.toString()}`),
    serverApiFetch<PaginatedResult<ProductDto>>('/products?pageSize=200'),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Expiring Soon</h1>
        <p className="text-sm text-slate-500">Batches nearing their expiry date.</p>
      </div>

      <form action="/admin/inventory/expiring" method="GET" className="flex items-end gap-2">
        <div className="w-40">
          <Input type="number" name="withinDays" min="1" defaultValue={withinDays} />
        </div>
        <div className="w-64">
          <Select name="productId" defaultValue={productId}>
            <option value="">All products</option>
            {productsResult.data.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name} ({product.sku})
              </option>
            ))}
          </Select>
        </div>
        <Button type="submit" variant="secondary">
          Filter
        </Button>
      </form>

      <Table>
        <Thead>
          <Th>Product</Th>
          <Th>SKU</Th>
          <Th>Batch #</Th>
          <Th>Expiry date</Th>
          <Th>On hand</Th>
          <Th>Days until expiry</Th>
        </Thead>
        <tbody>
          {batches.map((batch) => {
            const severityClass =
              batch.daysUntilExpiry <= CRITICAL_THRESHOLD_DAYS
                ? 'font-semibold text-red-600'
                : batch.daysUntilExpiry <= WARNING_THRESHOLD_DAYS
                  ? 'text-amber-600'
                  : '';
            return (
              <Tr key={batch.id}>
                <Td className={severityClass}>{batch.productName}</Td>
                <Td className={severityClass}>{batch.sku}</Td>
                <Td className={severityClass}>{batch.batchNumber ?? '—'}</Td>
                <Td className={severityClass}>
                  {batch.expiryDate ? new Date(batch.expiryDate).toLocaleDateString() : '—'}
                </Td>
                <Td className={severityClass}>{batch.quantityOnHand}</Td>
                <Td className={severityClass}>{batch.daysUntilExpiry}</Td>
              </Tr>
            );
          })}
          {batches.length === 0 && (
            <Tr>
              <Td className="text-slate-500">Nothing expiring in this window.</Td>
              <Td>{null}</Td>
              <Td>{null}</Td>
              <Td>{null}</Td>
              <Td>{null}</Td>
              <Td>{null}</Td>
            </Tr>
          )}
        </tbody>
      </Table>
    </div>
  );
}
