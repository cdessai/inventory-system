import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, PurchaseOrder, PurchaseOrderLine } from '@prisma/client';
import { PurchaseOrderDto, PurchaseOrderLineDto, PurchaseOrderStatus, StockMovementType } from '@inventory/shared-types';
import { PrismaService } from '../prisma/prisma.service';
import { InventoryService } from '../inventory/inventory.service';
import { InventoryMovementEventPayload } from '../events/inventory.events';
import { CreatePurchaseOrderDto } from './dto/create-purchase-order.dto';
import { UpdatePurchaseOrderDto } from './dto/update-purchase-order.dto';
import { ReceivePurchaseOrderDto } from './dto/receive-purchase-order.dto';

type PurchaseOrderWithRelations = PurchaseOrder & {
  supplier: { name: string };
  lines: (PurchaseOrderLine & { product: { name: string } })[];
};

export interface PurchaseOrderListItemDto {
  id: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  status: PurchaseOrderStatus;
  orderedAt: string | null;
  expectedAt: string | null;
  receivedAt: string | null;
  createdById: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  lineCount: number;
}

export interface PurchaseOrderFilters {
  status?: PurchaseOrderStatus;
  supplierId?: string;
}

export interface AutoGeneratePurchaseOrdersResult {
  createdPurchaseOrders: PurchaseOrderDto[];
  skippedProducts: Array<{ productId: string; productName: string; sku: string }>;
}

const PO_DETAIL_INCLUDE = {
  supplier: { select: { name: true } },
  lines: { include: { product: { select: { name: true } } } },
} satisfies Prisma.PurchaseOrderInclude;

@Injectable()
export class PurchasesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly inventoryService: InventoryService,
  ) {}

  private toLineDto(
    line: PurchaseOrderLine & { product: { name: string } },
  ): PurchaseOrderLineDto {
    return {
      id: line.id,
      productId: line.productId,
      productName: line.product.name,
      quantityOrdered: line.quantityOrdered.toString(),
      quantityReceived: line.quantityReceived.toString(),
      unitCost: line.unitCost.toString(),
    };
  }

  private toDto(po: PurchaseOrderWithRelations): PurchaseOrderDto {
    return {
      id: po.id,
      poNumber: po.poNumber,
      supplierId: po.supplierId,
      supplierName: po.supplier.name,
      status: po.status as PurchaseOrderStatus,
      orderedAt: po.orderedAt ? po.orderedAt.toISOString() : null,
      expectedAt: po.expectedAt ? po.expectedAt.toISOString() : null,
      receivedAt: po.receivedAt ? po.receivedAt.toISOString() : null,
      createdById: po.createdById,
      notes: po.notes,
      createdAt: po.createdAt.toISOString(),
      updatedAt: po.updatedAt.toISOString(),
      lines: po.lines.map((line) => this.toLineDto(line)),
    };
  }

  private async generatePoNumber(
    client: PrismaService | Prisma.TransactionClient = this.prisma,
  ): Promise<string> {
    const year = new Date().getFullYear();
    const startOfYear = new Date(year, 0, 1);
    const startOfNextYear = new Date(year + 1, 0, 1);
    const count = await client.purchaseOrder.count({
      where: { createdAt: { gte: startOfYear, lt: startOfNextYear } },
    });
    const sequence = (count + 1).toString().padStart(4, '0');
    return `PO-${year}-${sequence}`;
  }

  private async findOrThrow(id: string): Promise<PurchaseOrderWithRelations> {
    const po = await this.prisma.purchaseOrder.findUnique({
      where: { id },
      include: PO_DETAIL_INCLUDE,
    });
    if (!po) {
      throw new NotFoundException(`Purchase order ${id} not found`);
    }
    return po;
  }

  private async validateProducts(productIds: string[]): Promise<void> {
    const uniqueIds = [...new Set(productIds)];
    const products = await this.prisma.product.findMany({
      where: { id: { in: uniqueIds } },
    });
    const foundMap = new Map(products.map((product) => [product.id, product]));
    for (const id of uniqueIds) {
      const product = foundMap.get(id);
      if (!product) {
        throw new BadRequestException(`Product ${id} does not exist`);
      }
      if (!product.isActive) {
        throw new BadRequestException(`Product ${id} is not active`);
      }
    }
  }

  async findAll(filters: PurchaseOrderFilters): Promise<PurchaseOrderListItemDto[]> {
    const where: Prisma.PurchaseOrderWhereInput = {};
    if (filters.status) {
      where.status = filters.status;
    }
    if (filters.supplierId) {
      where.supplierId = filters.supplierId;
    }

    const rows = await this.prisma.purchaseOrder.findMany({
      where,
      include: {
        supplier: { select: { name: true } },
        _count: { select: { lines: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((po) => ({
      id: po.id,
      poNumber: po.poNumber,
      supplierId: po.supplierId,
      supplierName: po.supplier.name,
      status: po.status as PurchaseOrderStatus,
      orderedAt: po.orderedAt ? po.orderedAt.toISOString() : null,
      expectedAt: po.expectedAt ? po.expectedAt.toISOString() : null,
      receivedAt: po.receivedAt ? po.receivedAt.toISOString() : null,
      createdById: po.createdById,
      notes: po.notes,
      createdAt: po.createdAt.toISOString(),
      updatedAt: po.updatedAt.toISOString(),
      lineCount: po._count.lines,
    }));
  }

  async findOne(id: string): Promise<PurchaseOrderDto> {
    return this.toDto(await this.findOrThrow(id));
  }

  async create(dto: CreatePurchaseOrderDto, userId: string): Promise<PurchaseOrderDto> {
    await this.validateProducts(dto.lines.map((line) => line.productId));

    const poNumber = await this.generatePoNumber();

    const po = await this.prisma.purchaseOrder.create({
      data: {
        poNumber,
        supplierId: dto.supplierId,
        status: PurchaseOrderStatus.DRAFT,
        expectedAt: dto.expectedAt ? new Date(dto.expectedAt) : undefined,
        notes: dto.notes,
        createdById: userId,
        lines: {
          create: dto.lines.map((line) => ({
            productId: line.productId,
            quantityOrdered: line.quantityOrdered,
            unitCost: line.unitCost,
          })),
        },
      },
      include: PO_DETAIL_INCLUDE,
    });

    return this.toDto(po);
  }

  async update(id: string, dto: UpdatePurchaseOrderDto): Promise<PurchaseOrderDto> {
    const existing = await this.findOrThrow(id);
    if (existing.status !== PurchaseOrderStatus.DRAFT) {
      throw new BadRequestException('Only draft purchase orders can be updated');
    }

    if (dto.lines) {
      await this.validateProducts(dto.lines.map((line) => line.productId));
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.purchaseOrder.update({
        where: { id },
        data: {
          expectedAt: dto.expectedAt !== undefined ? new Date(dto.expectedAt) : undefined,
          notes: dto.notes !== undefined ? dto.notes : undefined,
        },
      });

      if (dto.lines) {
        await tx.purchaseOrderLine.deleteMany({ where: { purchaseOrderId: id } });
        await tx.purchaseOrderLine.createMany({
          data: dto.lines.map((line) => ({
            purchaseOrderId: id,
            productId: line.productId,
            quantityOrdered: line.quantityOrdered,
            unitCost: line.unitCost,
          })),
        });
      }

      return tx.purchaseOrder.findUniqueOrThrow({
        where: { id },
        include: PO_DETAIL_INCLUDE,
      });
    });

    return this.toDto(updated);
  }

  async order(id: string): Promise<PurchaseOrderDto> {
    const existing = await this.findOrThrow(id);
    if (existing.status !== PurchaseOrderStatus.DRAFT) {
      throw new BadRequestException('Only draft purchase orders can be marked as ordered');
    }

    const updated = await this.prisma.purchaseOrder.update({
      where: { id },
      data: { status: PurchaseOrderStatus.ORDERED, orderedAt: new Date() },
      include: PO_DETAIL_INCLUDE,
    });

    return this.toDto(updated);
  }

  async cancel(id: string): Promise<PurchaseOrderDto> {
    const existing = await this.findOrThrow(id);
    if (
      existing.status !== PurchaseOrderStatus.DRAFT &&
      existing.status !== PurchaseOrderStatus.ORDERED
    ) {
      throw new BadRequestException(
        'Only draft or ordered purchase orders can be cancelled (stock has already been received)',
      );
    }

    const updated = await this.prisma.purchaseOrder.update({
      where: { id },
      data: { status: PurchaseOrderStatus.CANCELLED },
      include: PO_DETAIL_INCLUDE,
    });

    return this.toDto(updated);
  }

  async receive(
    id: string,
    dto: ReceivePurchaseOrderDto,
    userId: string,
  ): Promise<PurchaseOrderDto> {
    const existing = await this.findOrThrow(id);
    if (
      existing.status !== PurchaseOrderStatus.ORDERED &&
      existing.status !== PurchaseOrderStatus.PARTIALLY_RECEIVED
    ) {
      throw new BadRequestException(
        'Only ordered or partially received purchase orders can receive stock',
      );
    }

    const lineMap = new Map(existing.lines.map((line) => [line.id, line]));
    // Track a running received total per line so that multiple entries for the same
    // line within a single request are validated cumulatively, not just individually.
    const runningReceived = new Map(existing.lines.map((line) => [line.id, line.quantityReceived]));
    for (const receiveLine of dto.lines) {
      const line = lineMap.get(receiveLine.purchaseOrderLineId);
      if (!line) {
        throw new BadRequestException(
          `Purchase order line ${receiveLine.purchaseOrderLineId} does not belong to purchase order ${id}`,
        );
      }
      const alreadyReceived = runningReceived.get(line.id)!;
      const newTotal = new Prisma.Decimal(alreadyReceived).add(receiveLine.quantityReceived);
      if (newTotal.gt(line.quantityOrdered)) {
        throw new BadRequestException(
          `Line ${line.id}: receiving ${receiveLine.quantityReceived} would exceed quantity ordered ` +
            `(already received ${alreadyReceived.toString()} of ${line.quantityOrdered.toString()})`,
        );
      }
      runningReceived.set(line.id, newTotal);
    }

    const movementPayloads: InventoryMovementEventPayload[] = [];

    await this.prisma.$transaction(async (tx) => {
      for (const receiveLine of dto.lines) {
        const line = lineMap.get(receiveLine.purchaseOrderLineId)!;

        const payload = await this.inventoryService.receiveIntoBatch(tx, {
          productId: line.productId,
          quantity: receiveLine.quantityReceived,
          type: StockMovementType.PURCHASE_RECEIPT,
          referenceType: 'PURCHASE_ORDER',
          referenceId: id,
          userId,
          batchNumber: receiveLine.batchNumber ?? null,
          expiryDate: receiveLine.expiryDate ? new Date(receiveLine.expiryDate) : null,
          purchaseOrderLineId: line.id,
        });
        movementPayloads.push(payload);

        await tx.purchaseOrderLine.update({
          where: { id: line.id },
          data: { quantityReceived: { increment: receiveLine.quantityReceived } },
        });
      }

      const refreshedLines = await tx.purchaseOrderLine.findMany({
        where: { purchaseOrderId: id },
      });
      const fullyReceived = refreshedLines.every((line) =>
        new Prisma.Decimal(line.quantityReceived).equals(line.quantityOrdered),
      );
      const newStatus = fullyReceived
        ? PurchaseOrderStatus.RECEIVED
        : PurchaseOrderStatus.PARTIALLY_RECEIVED;

      await tx.purchaseOrder.update({
        where: { id },
        data: {
          status: newStatus,
          receivedAt: fullyReceived ? new Date() : undefined,
        },
      });
    });

    for (const payload of movementPayloads) {
      this.inventoryService.emitMovement(payload);
    }

    return this.findOne(id);
  }

  async autoGenerateFromLowStock(userId: string): Promise<AutoGeneratePurchaseOrdersResult> {
    const lowStockRows = await this.prisma.$queryRaw<Array<{ productId: string }>>`
      SELECT i."productId" as "productId"
      FROM inventory i
      JOIN products p ON p.id = i."productId"
      WHERE i."quantityOnHand" <= i."reorderThreshold" AND p."isActive" = true
    `;
    const lowStockProductIds = lowStockRows.map((row) => row.productId);

    if (lowStockProductIds.length === 0) {
      return { createdPurchaseOrders: [], skippedProducts: [] };
    }

    const products = await this.prisma.product.findMany({
      where: { id: { in: lowStockProductIds } },
      include: { inventory: true, defaultSupplier: true },
    });

    const skippedProducts: AutoGeneratePurchaseOrdersResult['skippedProducts'] = [];
    const bySupplier = new Map<string, typeof products>();
    for (const product of products) {
      if (!product.defaultSupplierId || !product.inventory) {
        skippedProducts.push({
          productId: product.id,
          productName: product.name,
          sku: product.sku,
        });
        continue;
      }
      const group = bySupplier.get(product.defaultSupplierId) ?? [];
      group.push(product);
      bySupplier.set(product.defaultSupplierId, group);
    }

    if (bySupplier.size === 0) {
      return { createdPurchaseOrders: [], skippedProducts };
    }

    const createdIds = await this.prisma.$transaction(async (tx) => {
      const ids: string[] = [];
      for (const [supplierId, supplierProducts] of bySupplier) {
        const poNumber = await this.generatePoNumber(tx);
        const po = await tx.purchaseOrder.create({
          data: {
            poNumber,
            supplierId,
            status: PurchaseOrderStatus.DRAFT,
            createdById: userId,
            lines: {
              create: supplierProducts.map((product) => ({
                productId: product.id,
                quantityOrdered: product.inventory!.reorderQuantity,
                unitCost: product.costPrice,
              })),
            },
          },
        });
        ids.push(po.id);
      }
      return ids;
    });

    const createdPurchaseOrders: PurchaseOrderDto[] = [];
    for (const poId of createdIds) {
      createdPurchaseOrders.push(this.toDto(await this.findOrThrow(poId)));
    }

    return { createdPurchaseOrders, skippedProducts };
  }
}
