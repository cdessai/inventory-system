import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Role, StockMovementType } from '@inventory/shared-types';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AdjustStockDto, UpdateThresholdsDto } from './dto/adjust-stock.dto';
import { InventoryService } from './inventory.service';

@Controller('inventory')
@Roles(Role.ADMIN, Role.MANAGER)
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get()
  list() {
    return this.inventoryService.listStock();
  }

  @Get('low-stock')
  lowStock() {
    return this.inventoryService.listLowStock();
  }

  @Get('movements')
  movements(
    @Query('productId') productId?: string,
    @Query('type') type?: StockMovementType,
    @Query('limit') limit?: string,
  ) {
    return this.inventoryService.listMovements({
      productId,
      type,
      limit: limit ? parseInt(limit, 10) : undefined,
    });
  }

  @Get('expiring')
  expiring(@Query('withinDays') withinDays?: string, @Query('productId') productId?: string) {
    return this.inventoryService.listExpiringBatches({
      withinDays: withinDays ? parseInt(withinDays, 10) : 7,
      productId,
    });
  }

  @Get(':productId')
  getOne(@Param('productId') productId: string) {
    return this.inventoryService.getStock(productId);
  }

  @Get(':productId/batches')
  batches(@Param('productId') productId: string) {
    return this.inventoryService.listBatchesForProduct(productId);
  }

  @Post('adjust')
  adjust(@Body() dto: AdjustStockDto, @CurrentUser() user: { id: string }) {
    return this.inventoryService.adjustStock({ ...dto, userId: user.id });
  }

  @Patch(':productId/thresholds')
  updateThresholds(@Param('productId') productId: string, @Body() dto: UpdateThresholdsDto) {
    return this.inventoryService.updateThresholds(productId, dto);
  }
}
