import { PurchaseOrderDto, PurchaseOrderStatus } from '@inventory/shared-types';
import { serverApiFetch } from '@/lib/server-api';
import { formatMoney } from '@/lib/money';
import { cancelPurchaseOrder, orderPurchaseOrder, receivePurchaseOrder } from '@/lib/actions/purchases.actions';
import { Card } from '@/components/ui/card';
import { Table, Thead, Th, Tr, Td } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default async function PurchaseOrderDetailPage({ params }: { params: { id: string } }) {
  const po = await serverApiFetch<PurchaseOrderDto>(`/purchases/${params.id}`);

  const orderPurchaseOrderWithId = orderPurchaseOrder.bind(null, po.id);
  const cancelPurchaseOrderWithId = cancelPurchaseOrder.bind(null, po.id);
  const receivePurchaseOrderWithId = receivePurchaseOrder.bind(null, po.id);

  const canOrder = po.status === PurchaseOrderStatus.DRAFT;
  const canReceive =
    po.status === PurchaseOrderStatus.ORDERED || po.status === PurchaseOrderStatus.PARTIALLY_RECEIVED;
  const canCancel = po.status === PurchaseOrderStatus.DRAFT || po.status === PurchaseOrderStatus.ORDERED;

  const remainingLines = po.lines.filter(
    (line) => parseFloat(line.quantityReceived) < parseFloat(line.quantityOrdered),
  );

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{po.poNumber}</h1>
          <p className="text-sm text-slate-500">{po.supplierName}</p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-700">{po.status}</span>
      </div>

      <Card className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
        <div>
          <div className="text-slate-500">Ordered</div>
          <div>{po.orderedAt ? new Date(po.orderedAt).toLocaleDateString() : '—'}</div>
        </div>
        <div>
          <div className="text-slate-500">Expected</div>
          <div>{po.expectedAt ? new Date(po.expectedAt).toLocaleDateString() : '—'}</div>
        </div>
        <div>
          <div className="text-slate-500">Received</div>
          <div>{po.receivedAt ? new Date(po.receivedAt).toLocaleDateString() : '—'}</div>
        </div>
        <div>
          <div className="text-slate-500">Notes</div>
          <div>{po.notes ?? '—'}</div>
        </div>
      </Card>

      <Table>
        <Thead>
          <Th>Product</Th>
          <Th>Ordered</Th>
          <Th>Received</Th>
          <Th>Unit cost</Th>
        </Thead>
        <tbody>
          {po.lines.map((line) => (
            <Tr key={line.id}>
              <Td>{line.productName}</Td>
              <Td>{line.quantityOrdered}</Td>
              <Td>{line.quantityReceived}</Td>
              <Td>{formatMoney(line.unitCost)}</Td>
            </Tr>
          ))}
        </tbody>
      </Table>

      <div className="flex gap-3">
        {canOrder && (
          <form action={orderPurchaseOrderWithId}>
            <Button type="submit">Mark as Ordered</Button>
          </form>
        )}
        {canCancel && (
          <form action={cancelPurchaseOrderWithId}>
            <Button type="submit" variant="danger">
              Cancel Order
            </Button>
          </form>
        )}
      </div>

      {canReceive && remainingLines.length > 0 && (
        <Card>
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Receive stock</h2>
          <form action={receivePurchaseOrderWithId} className="space-y-4">
            <Table>
              <Thead>
                <Th>Product</Th>
                <Th>Ordered</Th>
                <Th>Received so far</Th>
                <Th>Receive now</Th>
                <Th>Batch #</Th>
                <Th>Expiry date</Th>
              </Thead>
              <tbody>
                {remainingLines.map((line) => {
                  const remaining = parseFloat(line.quantityOrdered) - parseFloat(line.quantityReceived);
                  return (
                    <Tr key={line.id}>
                      <Td>{line.productName}</Td>
                      <Td>{line.quantityOrdered}</Td>
                      <Td>{line.quantityReceived}</Td>
                      <Td>
                        <input type="hidden" name="purchaseOrderLineId" value={line.id} />
                        <Input type="number" name="quantityReceived" min="0" max={remaining} defaultValue={0} />
                      </Td>
                      <Td>
                        <Input type="text" name="batchNumber" placeholder="Batch # (optional)" />
                      </Td>
                      <Td>
                        <Input type="date" name="expiryDate" />
                      </Td>
                    </Tr>
                  );
                })}
              </tbody>
            </Table>
            <Button type="submit">Receive Stock</Button>
          </form>
        </Card>
      )}
    </div>
  );
}
