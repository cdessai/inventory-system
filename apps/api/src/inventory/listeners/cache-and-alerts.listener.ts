import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { RedisService } from '../../redis/redis.service';
import { INVENTORY_MOVEMENT_EVENT, InventoryMovementEventPayload } from '../../events/inventory.events';

@Injectable()
export class CacheAndAlertsListener {
  constructor(private readonly redis: RedisService) {}

  @OnEvent(INVENTORY_MOVEMENT_EVENT)
  async handleMovement(payload: InventoryMovementEventPayload) {
    const pipeline = this.redis.pipeline();
    pipeline.del(`product:id:${payload.productId}`);
    if (payload.barcode) {
      pipeline.del(`product:barcode:${payload.barcode}`);
    }
    pipeline.set(`stock:qty:${payload.productId}`, payload.quantityAfter);
    if (payload.isLowStock) {
      pipeline.sadd('alerts:low-stock', payload.productId);
    } else {
      pipeline.srem('alerts:low-stock', payload.productId);
    }
    await pipeline.exec();
  }
}
