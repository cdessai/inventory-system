import { Module } from '@nestjs/common';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';
import { CacheAndAlertsListener } from './listeners/cache-and-alerts.listener';

@Module({
  controllers: [InventoryController],
  providers: [InventoryService, CacheAndAlertsListener],
  exports: [InventoryService],
})
export class InventoryModule {}
