import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { AuthUserDto, PurchaseOrderStatus, Role } from '@inventory/shared-types';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { PurchasesService } from './purchases.service';
import { CreatePurchaseOrderDto } from './dto/create-purchase-order.dto';
import { UpdatePurchaseOrderDto } from './dto/update-purchase-order.dto';
import { ReceivePurchaseOrderDto } from './dto/receive-purchase-order.dto';

@Controller('purchases')
@Roles(Role.ADMIN, Role.MANAGER)
export class PurchasesController {
  constructor(private readonly purchasesService: PurchasesService) {}

  @Get()
  findAll(@Query('status') status?: PurchaseOrderStatus, @Query('supplierId') supplierId?: string) {
    return this.purchasesService.findAll({ status, supplierId });
  }

  @Post()
  create(@Body() dto: CreatePurchaseOrderDto, @CurrentUser() user: AuthUserDto) {
    return this.purchasesService.create(dto, user.id);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.purchasesService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdatePurchaseOrderDto) {
    return this.purchasesService.update(id, dto);
  }

  @Post(':id/order')
  order(@Param('id') id: string) {
    return this.purchasesService.order(id);
  }

  @Post(':id/receive')
  receive(
    @Param('id') id: string,
    @Body() dto: ReceivePurchaseOrderDto,
    @CurrentUser() user: AuthUserDto,
  ) {
    return this.purchasesService.receive(id, dto, user.id);
  }

  @Post(':id/cancel')
  cancel(@Param('id') id: string) {
    return this.purchasesService.cancel(id);
  }

  @Post('auto-generate')
  autoGenerate(@CurrentUser() user: AuthUserDto) {
    return this.purchasesService.autoGenerateFromLowStock(user.id);
  }
}
