import { ProductDto, StockMovementDto, StockMovementType } from '@inventory/shared-types';
import { serverApiFetch } from '@/lib/server-api';
import { Table, Thead, Th, Tr, Td } from '@/components/ui/table';
import { Select } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

interface PaginatedResult<T> {
  data: T[];
}

export default async function StockMovementsPage({
  searchParams,
}: {
  searchParams: { productId?: string };
}) {
  const productId = searchParams.productId ?? '';

  const movementParams = new URLSearchParams();
  if (productId) movementParams.set('productId', productId);
  movementParams.set('limit', '100');

  const [movements, productsResult] = await Promise.all([
    serverApiFetch<StockMovementDto[]>(`/inventory/movements?${movementParams.toString()}`),
    serverApiFetch<PaginatedResult<ProductDto>>('/products?pageSize=500'),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-slate-900">Stock Movements</h1>

      <form action="/admin/inventory/movements" method="GET" className="flex items-end gap-2">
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
          <Th>Type</Th>
          <Th>Delta</Th>
          <Th>Quantity after</Th>
          <Th>Reference</Th>
          <Th>Date</Th>
        </Thead>
        <tbody>
          {movements.map((movement) => {
            const delta = parseFloat(movement.quantityDelta);
            return (
              <Tr key={movement.id}>
                <Td>{movement.productName}</Td>
                <Td>{formatType(movement.type)}</Td>
                <Td className={delta < 0 ? 'text-red-600' : 'text-emerald-700'}>
                  {delta > 0 ? `+${movement.quantityDelta}` : movement.quantityDelta}
                </Td>
                <Td>{movement.quantityAfter}</Td>
                <Td>{movement.referenceType}</Td>
                <Td>{new Date(movement.createdAt).toLocaleString()}</Td>
              </Tr>
            );
          })}
          {movements.length === 0 && (
            <Tr>
              <Td className="text-slate-500">No stock movements found.</Td>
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

function formatType(type: StockMovementType): string {
  return type.replaceAll('_', ' ');
}
