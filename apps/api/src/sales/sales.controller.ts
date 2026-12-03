import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { AuthUserDto, Role } from '@inventory/shared-types';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { SalesService } from './sales.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { RefundSaleDto } from './dto/refund-sale.dto';

@Controller('sales')
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Post()
  @Roles(Role.CASHIER, Role.MANAGER, Role.ADMIN)
  create(@Body() dto: CreateSaleDto, @CurrentUser() user: AuthUserDto) {
    return this.salesService.create(dto, user);
  }

  @Get()
  @Roles(Role.ADMIN, Role.MANAGER, Role.CASHIER)
  findAll(
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('cashierId') cashierId?: string,
    @CurrentUser() user?: AuthUserDto,
  ) {
    // A cashier may only ever list their own sales, regardless of what
    // cashierId they pass — ADMIN/MANAGER can filter by any cashier or omit it.
    const scopedCashierId = user?.role === Role.CASHIER ? user.id : cashierId;
    return this.salesService.findAll({ from, to, cashierId: scopedCashierId });
  }

  @Get(':id')
  @Roles(Role.ADMIN, Role.MANAGER, Role.CASHIER)
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUserDto) {
    return this.salesService.findOne(id, user);
  }

  @Post(':id/void')
  @Roles(Role.MANAGER, Role.ADMIN)
  void(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUserDto) {
    return this.salesService.void(id, user);
  }

  @Post(':id/refund')
  @Roles(Role.MANAGER, Role.ADMIN)
  refund(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RefundSaleDto,
    @CurrentUser() user: AuthUserDto,
  ) {
    return this.salesService.refund(id, dto, user);
  }
}
