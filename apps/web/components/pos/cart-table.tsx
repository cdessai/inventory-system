import { Table, Thead, Th, Tr, Td } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatMoney } from '@/lib/money';
import { CartLine, allowsFractionalQuantity } from './checkout';

export function CartTable({
  cart,
  onQuantityChange,
  onDiscountChange,
  onRemove,
}: {
  cart: CartLine[];
  onQuantityChange: (productId: string, quantity: number) => void;
  onDiscountChange: (productId: string, lineDiscount: number) => void;
  onRemove: (productId: string) => void;
}) {
  if (cart.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
        Scan or search for a product to start this sale.
      </div>
    );
  }

  return (
    <Table>
      <Thead>
        <Th>Product</Th>
        <Th>Unit Price</Th>
        <Th>Qty</Th>
        <Th>Discount</Th>
        <Th>Line Total</Th>
        <Th>{''}</Th>
      </Thead>
      <tbody>
        {cart.map((line) => {
          const gross = line.unitPrice * line.quantity;
          const lineTotal = Math.max(gross - line.lineDiscount, 0);
          const overStock = line.quantity > line.availableQty;
          const outOfStock = line.availableQty <= 0;

          return (
            <Tr key={line.productId}>
              <Td>
                <div className="font-medium text-slate-900">{line.name}</div>
                <div className="text-xs text-slate-500">{line.sku}</div>
                {outOfStock ? (
                  <div className="mt-1 text-xs font-medium text-red-600">Out of stock</div>
                ) : line.availableQty <= 5 ? (
                  <div className="mt-1 text-xs text-amber-600">Only {line.availableQty} in stock</div>
                ) : null}
              </Td>
              <Td>{formatMoney(line.unitPrice)}</Td>
              <Td>
                <div className="flex items-center gap-1">
                  <Input
                    type="number"
                    min={0}
                    max={line.availableQty}
                    step={allowsFractionalQuantity(line.unitOfMeasure) ? '0.01' : '1'}
                    value={line.quantity}
                    onChange={(e) => onQuantityChange(line.productId, Number(e.target.value))}
                    className="w-20"
                  />
                  <span className="text-xs text-slate-500">{line.unitOfMeasure.toLowerCase()}</span>
                </div>
                {overStock && (
                  <div className="mt-1 text-xs font-medium text-red-600">
                    Max available: {line.availableQty}
                  </div>
                )}
              </Td>
              <Td>
                <Input
                  type="number"
                  min={0}
                  max={gross}
                  step="0.01"
                  value={line.lineDiscount}
                  onChange={(e) => onDiscountChange(line.productId, Number(e.target.value))}
                  className="w-24"
                />
              </Td>
              <Td className="font-medium text-slate-900">{formatMoney(lineTotal)}</Td>
              <Td>
                <Button variant="ghost" onClick={() => onRemove(line.productId)}>
                  Remove
                </Button>
              </Td>
            </Tr>
          );
        })}
      </tbody>
    </Table>
  );
}
