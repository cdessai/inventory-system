import Link from 'next/link';
import { InventoryDto } from '@inventory/shared-types';
import { serverApiFetch } from '@/lib/server-api';
import { adjustStock } from '@/lib/actions/inventory.actions';
import { Table, Thead, Th, Tr, Td } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export default async function InventoryPage() {
  const stock = await serverApiFetch<InventoryDto[]>('/inventory');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Inventory</h1>
          <p className="text-sm text-slate-500">{stock.length} products tracked</p>
        </div>
        <Link href="/admin/inventory/movements" className="text-sm text-emerald-700 hover:underline">
          View stock movements
        </Link>
      </div>

      <Table>
        <Thead>
          <Th>Product</Th>
          <Th>SKU</Th>
          <Th>On hand</Th>
          <Th>Reorder threshold</Th>
          <Th>Reorder quantity</Th>
          <Th>Adjust stock</Th>
          <Th>Batches</Th>
        </Thead>
        <tbody>
          {stock.map((item) => {
            const isLow = parseFloat(item.quantityOnHand) <= item.reorderThreshold;
            return (
              <Tr key={item.productId}>
                <Td className={isLow ? 'font-medium text-red-600' : ''}>{item.productName}</Td>
                <Td>{item.sku}</Td>
                <Td className={isLow ? 'font-medium text-red-600' : ''}>{item.quantityOnHand}</Td>
                <Td>{item.reorderThreshold}</Td>
                <Td>{item.reorderQuantity}</Td>
                <Td>
                  <form action={adjustStock} className="flex items-center gap-2">
                    <input type="hidden" name="productId" value={item.productId} />
                    <Input type="number" name="delta" placeholder="Δ" className="w-20" required />
                    <Input type="text" name="reason" placeholder="Reason" className="w-40" required />
                    <Button type="submit" variant="secondary">
                      Adjust
                    </Button>
                  </form>
                </Td>
                <Td>
                  <Link
                    href={`/admin/inventory/batches?productId=${item.productId}`}
                    className="text-emerald-700 hover:underline"
                  >
                    Batches
                  </Link>
                </Td>
              </Tr>
            );
          })}
          {stock.length === 0 && (
            <Tr>
              <Td className="text-slate-500">No inventory records found.</Td>
              <Td>{null}</Td>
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
