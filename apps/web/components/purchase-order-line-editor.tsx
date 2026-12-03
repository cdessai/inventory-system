'use client';

import { useState } from 'react';
import { ProductDto } from '@inventory/shared-types';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';

interface LineRow {
  productId: string;
  quantityOrdered: number;
  unitCost: number;
}

export function PurchaseOrderLineEditor({ products }: { products: ProductDto[] }) {
  const [rows, setRows] = useState<LineRow[]>([
    { productId: products[0]?.id ?? '', quantityOrdered: 1, unitCost: 0 },
  ]);

  function updateRow(index: number, patch: Partial<LineRow>) {
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  function addRow() {
    setRows((prev) => [...prev, { productId: products[0]?.id ?? '', quantityOrdered: 1, unitCost: 0 }]);
  }

  function removeRow(index: number) {
    setRows((prev) => prev.filter((_, i) => i !== index));
  }

  return (
    <div className="space-y-3">
      <input type="hidden" name="lines" value={JSON.stringify(rows)} />

      <div className="grid grid-cols-[1fr_7rem_7rem_5rem] gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
        <span>Product</span>
        <span>Quantity</span>
        <span>Unit cost (₹)</span>
        <span />
      </div>

      {rows.map((row, index) => (
        <div key={index} className="grid grid-cols-[1fr_7rem_7rem_5rem] items-center gap-2">
          <Select value={row.productId} onChange={(e) => updateRow(index, { productId: e.target.value })}>
            <option value="">Select a product</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name} ({product.sku})
              </option>
            ))}
          </Select>
          <Input
            type="number"
            min="1"
            value={row.quantityOrdered}
            onChange={(e) => updateRow(index, { quantityOrdered: Number(e.target.value) })}
          />
          <Input
            type="number"
            min="0"
            step="0.01"
            value={row.unitCost}
            onChange={(e) => updateRow(index, { unitCost: Number(e.target.value) })}
          />
          <Button type="button" variant="ghost" onClick={() => removeRow(index)} disabled={rows.length === 1}>
            Remove
          </Button>
        </div>
      ))}

      <Button type="button" variant="secondary" onClick={addRow}>
        Add line
      </Button>
    </div>
  );
}
