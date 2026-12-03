import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  LowStockReportRow,
  PaymentMethod,
  PurchaseHistoryRow,
  SalesSummaryReport,
  TopProductRow,
} from '@inventory/shared-types';
import { PrismaService } from '../prisma/prisma.service';

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Parses a query-string date boundary. Bare `YYYY-MM-DD` values are treated as
   * calendar dates: when used as an upper bound they're pushed to the end of that
   * day so a `to=2026-08-17` filter still includes sales made during that day.
   */
  private parseDateBoundary(value: string | undefined, endOfDay = false): Date | undefined {
    if (value === undefined || value === '') {
      return undefined;
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException(`Invalid date value: ${value}`);
    }
    if (endOfDay && DATE_ONLY_PATTERN.test(value)) {
      date.setUTCHours(23, 59, 59, 999);
    }
    return date;
  }

  /** Resolves an optional from/to pair, defaulting to the trailing 30-day window. */
  private resolveDateRange(fromStr?: string, toStr?: string): { from: Date; to: Date } {
    const to = this.parseDateBoundary(toStr, true) ?? new Date();
    const from = this.parseDateBoundary(fromStr) ?? new Date(to.getTime() - THIRTY_DAYS_MS);
    return { from, to };
  }

  async getSalesSummary(fromStr?: string, toStr?: string): Promise<SalesSummaryReport> {
    const { from, to } = this.resolveDateRange(fromStr, toStr);

    const rows = await this.prisma.$queryRaw<
      Array<{
        date: Date;
        transactionCount: bigint | number;
        subtotal: Prisma.Decimal | string;
        taxTotal: Prisma.Decimal | string;
        cgstTotal: Prisma.Decimal | string;
        sgstTotal: Prisma.Decimal | string;
        discountTotal: Prisma.Decimal | string;
        grandTotal: Prisma.Decimal | string;
      }>
    >(Prisma.sql`
      SELECT date_trunc('day', "createdAt") as "date",
             COUNT(*)::int as "transactionCount",
             SUM(subtotal) as "subtotal",
             SUM("taxTotal") as "taxTotal",
             SUM("cgstTotal") as "cgstTotal",
             SUM("sgstTotal") as "sgstTotal",
             SUM("discountTotal") as "discountTotal",
             SUM("grandTotal") as "grandTotal"
      FROM sales
      WHERE status = 'COMPLETED'
        AND "createdAt" >= ${from}
        AND "createdAt" <= ${to}
      GROUP BY date_trunc('day', "createdAt")
      ORDER BY "date" ASC
    `);

    const paymentGroups = await this.prisma.sale.groupBy({
      by: ['paymentMethod'],
      where: {
        status: 'COMPLETED',
        createdAt: { gte: from, lte: to },
      },
      _sum: { grandTotal: true },
    });

    const byPaymentMethod = Object.values(PaymentMethod).reduce(
      (acc, method) => {
        acc[method] = '0.00';
        return acc;
      },
      {} as Record<PaymentMethod, string>,
    );
    for (const group of paymentGroups) {
      byPaymentMethod[group.paymentMethod as PaymentMethod] = (
        group._sum.grandTotal ?? new Prisma.Decimal(0)
      ).toString();
    }

    return {
      from: from.toISOString(),
      to: to.toISOString(),
      rows: rows.map((row) => ({
        date: row.date.toISOString(),
        transactionCount: Number(row.transactionCount),
        subtotal: row.subtotal.toString(),
        taxTotal: row.taxTotal.toString(),
        cgstTotal: row.cgstTotal.toString(),
        sgstTotal: row.sgstTotal.toString(),
        discountTotal: row.discountTotal.toString(),
        grandTotal: row.grandTotal.toString(),
      })),
      byPaymentMethod,
    };
  }

  /**
   * Self-contained equivalent of InventoryService#listLowStock. Duplicated here
   * (rather than importing InventoryModule) so Reports stays a read-only,
   * dependency-free module.
   */
  async getLowStock(): Promise<LowStockReportRow[]> {
    const rows = await this.prisma.$queryRaw<
      Array<{
        productId: string;
        productName: string;
        sku: string;
        quantityOnHand: string;
        reorderThreshold: number;
        reorderQuantity: number;
      }>
    >(Prisma.sql`
      SELECT i."productId" as "productId", p.name as "productName", p.sku as "sku",
             i."quantityOnHand" as "quantityOnHand", i."reorderThreshold" as "reorderThreshold",
             i."reorderQuantity" as "reorderQuantity"
      FROM inventory i
      JOIN products p ON p.id = i."productId"
      WHERE i."quantityOnHand" <= i."reorderThreshold"
      ORDER BY (i."reorderThreshold" - i."quantityOnHand") DESC
    `);

    return rows.map((row) => {
      const quantityOnHand = new Prisma.Decimal(row.quantityOnHand);
      const deficit = new Prisma.Decimal(row.reorderThreshold).sub(quantityOnHand);
      return {
        productId: row.productId,
        productName: row.productName,
        sku: row.sku,
        quantityOnHand: quantityOnHand.toString(),
        reorderThreshold: row.reorderThreshold,
        reorderQuantity: row.reorderQuantity,
        deficit: deficit.toString(),
      };
    });
  }

  async getPurchaseHistory(
    fromStr?: string,
    toStr?: string,
    supplierId?: string,
  ): Promise<PurchaseHistoryRow[]> {
    const from = this.parseDateBoundary(fromStr);
    const to = this.parseDateBoundary(toStr, true);

    const conditions: Prisma.Sql[] = [];
    if (from) conditions.push(Prisma.sql`po."createdAt" >= ${from}`);
    if (to) conditions.push(Prisma.sql`po."createdAt" <= ${to}`);
    if (supplierId) conditions.push(Prisma.sql`po."supplierId" = ${supplierId}`);

    const whereClause =
      conditions.length > 0 ? Prisma.sql`WHERE ${Prisma.join(conditions, ' AND ')}` : Prisma.empty;

    const rows = await this.prisma.$queryRaw<
      Array<{
        purchaseOrderId: string;
        poNumber: string;
        supplierName: string;
        status: string;
        orderedAt: Date | null;
        receivedAt: Date | null;
        totalOrdered: number;
        totalReceived: number;
        totalCost: Prisma.Decimal | string;
      }>
    >(Prisma.sql`
      SELECT po.id as "purchaseOrderId", po."poNumber" as "poNumber", s.name as "supplierName",
             po.status as "status", po."orderedAt" as "orderedAt", po."receivedAt" as "receivedAt",
             COALESCE(SUM(pol."quantityOrdered"), 0)::int as "totalOrdered",
             COALESCE(SUM(pol."quantityReceived"), 0)::int as "totalReceived",
             COALESCE(SUM(pol."quantityOrdered" * pol."unitCost"), 0) as "totalCost"
      FROM purchase_orders po
      JOIN suppliers s ON s.id = po."supplierId"
      LEFT JOIN purchase_order_lines pol ON pol."purchaseOrderId" = po.id
      ${whereClause}
      GROUP BY po.id, s.name
      ORDER BY po."createdAt" DESC
    `);

    return rows.map((row) => ({
      purchaseOrderId: row.purchaseOrderId,
      poNumber: row.poNumber,
      supplierName: row.supplierName,
      status: row.status,
      orderedAt: row.orderedAt ? row.orderedAt.toISOString() : null,
      receivedAt: row.receivedAt ? row.receivedAt.toISOString() : null,
      totalOrdered: Number(row.totalOrdered),
      totalReceived: Number(row.totalReceived),
      totalCost: row.totalCost.toString(),
    }));
  }

  async getTopProducts(
    fromStr?: string,
    toStr?: string,
    limitStr?: string,
  ): Promise<TopProductRow[]> {
    const { from, to } = this.resolveDateRange(fromStr, toStr);
    const parsedLimit = limitStr !== undefined ? parseInt(limitStr, 10) : NaN;
    const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? parsedLimit : 10;

    const rows = await this.prisma.$queryRaw<
      Array<{
        productId: string;
        productName: string;
        sku: string;
        quantitySold: number;
        revenue: Prisma.Decimal | string;
      }>
    >(Prisma.sql`
      SELECT sl."productId" as "productId", p.name as "productName", p.sku as "sku",
             SUM(sl.quantity)::int as "quantitySold",
             SUM(sl."lineTotal") as "revenue"
      FROM sale_lines sl
      JOIN sales s ON s.id = sl."saleId"
      JOIN products p ON p.id = sl."productId"
      WHERE s.status = 'COMPLETED'
        AND s."createdAt" >= ${from}
        AND s."createdAt" <= ${to}
      GROUP BY sl."productId", p.name, p.sku
      ORDER BY "quantitySold" DESC
      LIMIT ${limit}
    `);

    return rows.map((row) => ({
      productId: row.productId,
      productName: row.productName,
      sku: row.sku,
      quantitySold: Number(row.quantitySold),
      revenue: row.revenue.toString(),
    }));
  }
}
