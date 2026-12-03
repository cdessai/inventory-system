import Link from 'next/link';
import { InventoryDto } from '@inventory/shared-types';
import { serverApiFetch } from '@/lib/server-api';
import { autoGeneratePurchaseOrders } from '@/lib/actions/purchases.actions';
import { Card, StatCard } from '@/components/ui/card';
import { Table, Thead, Th, Tr, Td } from '@/components/ui/table';
import { Button } from '@/components/ui/button';

interface PurchaseOrderListItem {
  id: string;
  poNumber: string;
}

export default async function AdminDashboardPage() {
  const [lowStock, draftOrders, orderedOrders] = await Promise.all([
    serverApiFetch<InventoryDto[]>('/inventory/low-stock'),
    serverApiFetch<PurchaseOrderListItem[]>('/purchases?status=DRAFT'),
    serverApiFetch<PurchaseOrderListItem[]>('/purchases?status=ORDERED'),
  ]);

  const openPurchaseOrders = draftOrders.length + orderedOrders.length;
  const topLowStock = lowStock.slice(0, 5);

  return (
    <div className="space-y-8">
      <div className="rounded-xl border border-emerald-100 bg-gradient-to-r from-emerald-50 to-white p-5">
        <p className="mb-1 text-xs font-bold uppercase tracking-widest text-emerald-700">Chaitanya’s Super Mart</p>
        <h1 className="text-2xl font-bold text-slate-900">Store Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">Track stock health, purchasing and daily operations.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Low stock items"
          value={lowStock.length}
          tone={lowStock.length > 0 ? 'danger' : 'default'}
        />
        <StatCard label="Open purchase orders" value={openPurchaseOrders} />
        <Card className="flex flex-col justify-between gap-3">
          <div>
            <div className="text-sm font-medium text-slate-900">Auto-reorder low stock</div>
            <p className="text-sm text-slate-500">
              Draft purchase orders for every product currently below its reorder threshold, grouped by supplier.
            </p>
          </div>
          <form action={autoGeneratePurchaseOrders}>
            <Button type="submit" variant="primary" disabled={lowStock.length === 0}>
              Generate Purchase Orders
            </Button>
          </form>
        </Card>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Low stock products</h2>
          <Link href="/admin/inventory" className="text-sm text-emerald-700 hover:underline">
            View all inventory
          </Link>
        </div>

        {topLowStock.length === 0 ? (
          <p className="text-sm text-slate-500">No products are currently below their reorder threshold.</p>
        ) : (
          <Table>
            <Thead>
              <Th>Product</Th>
              <Th>SKU</Th>
              <Th>On hand</Th>
              <Th>Reorder threshold</Th>
            </Thead>
            <tbody>
              {topLowStock.map((item) => (
                <Tr key={item.productId}>
                  <Td>
                    <Link href="/admin/inventory" className="text-emerald-700 hover:underline">
                      {item.productName}
                    </Link>
                  </Td>
                  <Td>{item.sku}</Td>
                  <Td>{item.quantityOnHand}</Td>
                  <Td>{item.reorderThreshold}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
      </div>
    </div>
  );
}
