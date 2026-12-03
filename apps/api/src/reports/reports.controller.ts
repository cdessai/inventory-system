import { Controller, Get, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { Role } from '@inventory/shared-types';
import { Roles } from '../common/decorators/roles.decorator';
import { ReportsService } from './reports.service';
import { toCsv } from './csv.util';

@Controller('reports')
@Roles(Role.ADMIN, Role.MANAGER)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('sales-summary')
  salesSummary(@Query('from') from?: string, @Query('to') to?: string) {
    return this.reportsService.getSalesSummary(from, to);
  }

  @Get('sales-summary/export')
  async salesSummaryExport(
    @Query('from') from: string | undefined,
    @Query('to') to: string | undefined,
    @Res() res: Response,
  ) {
    const report = await this.reportsService.getSalesSummary(from, to);
    const csv = toCsv(report.rows, [
      'date',
      'transactionCount',
      'subtotal',
      'taxTotal',
      'cgstTotal',
      'sgstTotal',
      'discountTotal',
      'grandTotal',
    ]);
    res.set({
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="sales-summary-${new Date().toISOString().slice(0, 10)}.csv"`,
    });
    res.send(csv);
  }

  @Get('low-stock')
  lowStock() {
    return this.reportsService.getLowStock();
  }

  @Get('low-stock/export')
  async lowStockExport(@Res() res: Response) {
    const rows = await this.reportsService.getLowStock();
    const csv = toCsv(rows, ['productName', 'sku', 'quantityOnHand', 'reorderThreshold', 'deficit']);
    res.set({
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="low-stock-${new Date().toISOString().slice(0, 10)}.csv"`,
    });
    res.send(csv);
  }

  @Get('purchase-history')
  purchaseHistory(
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('supplierId') supplierId?: string,
  ) {
    return this.reportsService.getPurchaseHistory(from, to, supplierId);
  }

  @Get('purchase-history/export')
  async purchaseHistoryExport(
    @Query('from') from: string | undefined,
    @Query('to') to: string | undefined,
    @Query('supplierId') supplierId: string | undefined,
    @Res() res: Response,
  ) {
    const rows = await this.reportsService.getPurchaseHistory(from, to, supplierId);
    const csv = toCsv(rows, [
      'poNumber',
      'supplierName',
      'status',
      'orderedAt',
      'receivedAt',
      'totalOrdered',
      'totalReceived',
      'totalCost',
    ]);
    res.set({
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="purchase-history-${new Date().toISOString().slice(0, 10)}.csv"`,
    });
    res.send(csv);
  }

  @Get('top-products')
  topProducts(
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('limit') limit?: string,
  ) {
    return this.reportsService.getTopProducts(from, to, limit);
  }

  @Get('top-products/export')
  async topProductsExport(
    @Query('from') from: string | undefined,
    @Query('to') to: string | undefined,
    @Query('limit') limit: string | undefined,
    @Res() res: Response,
  ) {
    const rows = await this.reportsService.getTopProducts(from, to, limit);
    const rowsWithRank = rows.map((row, index) => ({ rank: index + 1, ...row }));
    const csv = toCsv(rowsWithRank, ['rank', 'productName', 'sku', 'quantitySold', 'revenue']);
    res.set({
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="top-products-${new Date().toISOString().slice(0, 10)}.csv"`,
    });
    res.send(csv);
  }
}
