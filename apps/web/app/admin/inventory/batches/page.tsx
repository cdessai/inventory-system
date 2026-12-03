import { ProductBatchDto, ProductDto } from '@inventory/shared-types';
import { serverApiFetch } from '@/lib/server-api';
import { Table, Thead, Th, Tr, Td } from '@/components/ui/table';
import { Select } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

interface PaginatedResult<T> {
  data: T[];
}

export default async function ProductBatchesPage({
  searchParams,
}: {
  searchParams: { productId?: string };
}) {
  const productId = searchParams.productId ?? '';

  const productsResult = await serverApiFetch<PaginatedResult<ProductDto>>('/products?pageSize=200');

  const batches = productId
    ? await serverApiFetch<ProductBatchDto[]>(`/inventory/${productId}/batches`)
    : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Product Batches</h1>
        <p className="text-sm text-slate-500">Batch and expiry breakdown, ordered oldest-expiring first.</p>
      </div>

      <form action="/admin/inventory/batches" method="GET" className="flex items-end gap-2">
        <div className="w-64">
          <Select name="productId" defaultValue={productId}>
            <option value="">Select a product</option>
            {productsResult.data.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name} ({product.sku})
              </option>
            ))}
          </Select>
        </div>
        <Button type="submit" variant="secondary">
          View Batches
        </Button>
      </form>

      {batches === null ? (
        <p className="text-sm text-slate-500">Select a product above to see its batch breakdown.</p>
      ) : (
        <Table>
          <Thead>
            <Th>Batch #</Th>
            <Th>Expiry date</Th>
            <Th>On hand</Th>
            <Th>Received at</Th>
          </Thead>
          <tbody>
            {batches.map((batch) => (
              <Tr key={batch.id}>
                <Td>{batch.batchNumber ?? '—'}</Td>
                <Td>{batch.expiryDate ? new Date(batch.expiryDate).toLocaleDateString() : '—'}</Td>
                <Td>{batch.quantityOnHand}</Td>
                <Td>{new Date(batch.receivedAt).toLocaleString()}</Td>
              </Tr>
            ))}
            {batches.length === 0 && (
              <Tr>
                <Td className="text-slate-500">No batches found for this product.</Td>
                <Td>{null}</Td>
                <Td>{null}</Td>
                <Td>{null}</Td>
              </Tr>
            )}
          </tbody>
        </Table>
      )}
    </div>
  );
}
