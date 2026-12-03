import { ProductDto, SupplierDto } from '@inventory/shared-types';
import { serverApiFetch } from '@/lib/server-api';
import { createPurchaseOrder } from '@/lib/actions/purchases.actions';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/input';
import { PurchaseOrderLineEditor } from '@/components/purchase-order-line-editor';

interface PaginatedResult<T> {
  data: T[];
}

export default async function NewPurchaseOrderPage() {
  const [suppliers, productsResult] = await Promise.all([
    serverApiFetch<SupplierDto[]>('/suppliers?isActive=true'),
    serverApiFetch<PaginatedResult<ProductDto>>('/products?pageSize=500&isActive=true'),
  ]);

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-xl font-semibold text-slate-900">New Purchase Order</h1>

      <Card>
        <form action={createPurchaseOrder} className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="supplierId">Supplier</Label>
              <Select id="supplierId" name="supplierId" required>
                <option value="">Select a supplier</option>
                {suppliers.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="expectedAt">Expected date</Label>
              <Input id="expectedAt" name="expectedAt" type="date" />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="notes">Notes</Label>
              <Input id="notes" name="notes" />
            </div>
          </div>

          <div>
            <Label>Line items</Label>
            <PurchaseOrderLineEditor products={productsResult.data} />
          </div>

          <Button type="submit">Create Purchase Order</Button>
        </form>
      </Card>
    </div>
  );
}
