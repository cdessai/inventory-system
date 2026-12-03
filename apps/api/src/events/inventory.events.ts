import { StockMovementType } from '@inventory/shared-types';

export const INVENTORY_MOVEMENT_EVENT = 'inventory.movement';

export interface InventoryMovementEventPayload {
  productId: string;
  barcode: string | null;
  type: StockMovementType;
  quantityDelta: string;
  quantityAfter: string;
  reorderThreshold: number;
  isLowStock: boolean;
  batchId: string | null;
}
