import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Prisma } from '@prisma/client';
import { StockMovementType } from '@inventory/shared-types';
import { PrismaService } from '../prisma/prisma.service';
import { INVENTORY_MOVEMENT_EVENT, InventoryMovementEventPayload } from '../events/inventory.events';

type TxClient = Prisma.TransactionClient;
type Decimalish = Prisma.Decimal | number | string;

export interface ApplyMovementParams {
  productId: string;
  delta: Decimalish;
  type: StockMovementType;
  referenceType: string;
  referenceId?: string | null;
  userId?: string | null;
  notes?: string | null;
  batchId?: string | null;
  saleLineId?: string | null;
}

export interface ReceiveIntoBatchParams {
  productId: string;
  quantity: Decimalish;
  type: StockMovementType;
  referenceType: string;
  referenceId?: string | null;
  userId?: string | null;
  notes?: string | null;
  batchNumber?: string | null;
  expiryDate?: Date | null;
  purchaseOrderLineId?: string | null;
}

export interface ApplyFEFOMovementParams {
  productId: string;
  quantity: Decimalish;
  type: StockMovementType;
  referenceType: string;
  referenceId?: string | null;
  userId?: string | null;
  notes?: string | null;
  saleLineId?: string | null;
}

export interface ReverseSaleLineParams {
  saleLineId: string;
  newType: StockMovementType;
  newReferenceType: string;
  newReferenceId: string;
  userId?: string | null;
  notes?: string | null;
}

@Injectable()
export class InventoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   * The single row-level primitive behind every stock mutation. Must be called
   * with a tx client belonging to the caller's own $transaction(). Locks the
   * Inventory row with SELECT...FOR UPDATE before computing the new quantity so
   * two concurrent movements against the same product can't both read the same
   * starting value and lose an update — the same discipline applyFEFOMovement
   * needs for its batch reads below, so it's applied consistently here too.
   */
  async applyMovement(
    tx: TxClient,
    params: ApplyMovementParams,
  ): Promise<InventoryMovementEventPayload> {
    const delta = new Prisma.Decimal(params.delta);

    const locked = await tx.$queryRaw<Array<{ quantityOnHand: string; reorderThreshold: number }>>`
      SELECT "quantityOnHand", "reorderThreshold" FROM inventory WHERE "productId" = ${params.productId} FOR UPDATE
    `;
    const inventoryRow = locked[0];
    if (!inventoryRow) {
      throw new NotFoundException(`No inventory record for product ${params.productId}`);
    }

    const product = await tx.product.findUnique({
      where: { id: params.productId },
      select: { barcode: true },
    });
    if (!product) {
      throw new NotFoundException(`Product ${params.productId} not found`);
    }

    const currentQuantity = new Prisma.Decimal(inventoryRow.quantityOnHand);
    const quantityAfter = currentQuantity.add(delta);
    if (quantityAfter.lt(0)) {
      throw new BadRequestException(
        `Insufficient stock for product ${params.productId}: have ${currentQuantity.toString()}, requested delta ${delta.toString()}`,
      );
    }

    await tx.inventory.update({
      where: { productId: params.productId },
      data: { quantityOnHand: quantityAfter },
    });

    await tx.stockMovement.create({
      data: {
        productId: params.productId,
        type: params.type,
        quantityDelta: delta,
        quantityAfter,
        referenceType: params.referenceType,
        referenceId: params.referenceId ?? null,
        userId: params.userId ?? null,
        notes: params.notes ?? null,
        batchId: params.batchId ?? null,
        saleLineId: params.saleLineId ?? null,
      },
    });

    return {
      productId: params.productId,
      barcode: product.barcode,
      type: params.type,
      quantityDelta: delta.toString(),
      quantityAfter: quantityAfter.toString(),
      reorderThreshold: inventoryRow.reorderThreshold,
      isLowStock: quantityAfter.lte(inventoryRow.reorderThreshold),
      batchId: params.batchId ?? null,
    };
  }

  /**
   * Stock-in: purchase receipt, positive manual adjustment, or a new
   * product's opening balance. Creates a new batch, then applies the
   * movement against it.
   */
  async receiveIntoBatch(
    tx: TxClient,
    params: ReceiveIntoBatchParams,
  ): Promise<InventoryMovementEventPayload> {
    const quantity = new Prisma.Decimal(params.quantity);
    if (quantity.lte(0)) {
      throw new BadRequestException('Batch quantity must be positive');
    }

    const batch = await tx.productBatch.create({
      data: {
        productId: params.productId,
        quantityOnHand: quantity,
        batchNumber: params.batchNumber ?? null,
        expiryDate: params.expiryDate ?? null,
        purchaseOrderLineId: params.purchaseOrderLineId ?? null,
      },
    });

    return this.applyMovement(tx, {
      productId: params.productId,
      delta: quantity,
      type: params.type,
      referenceType: params.referenceType,
      referenceId: params.referenceId,
      userId: params.userId,
      notes: params.notes,
      batchId: batch.id,
    });
  }

  /**
   * Stock-out: sale or negative manual adjustment. Deducts FEFO (earliest
   * expiryDate first, undated batches treated as expiring last) — locks the
   * candidate batch rows with SELECT...FOR UPDATE so two concurrent
   * deductions against the same product can't both plan against the same
   * near-empty batch. A single call may touch more than one batch, so it
   * returns one payload per batch drawn from.
   */
  async applyFEFOMovement(
    tx: TxClient,
    params: ApplyFEFOMovementParams,
  ): Promise<InventoryMovementEventPayload[]> {
    const requested = new Prisma.Decimal(params.quantity);
    if (requested.lte(0)) {
      throw new BadRequestException('Requested quantity must be positive');
    }

    const candidates = await tx.$queryRaw<
      Array<{ id: string; quantityOnHand: string }>
    >`
      SELECT id, "quantityOnHand" FROM product_batches
      WHERE "productId" = ${params.productId} AND "quantityOnHand" > 0
      ORDER BY "expiryDate" ASC NULLS LAST, "receivedAt" ASC
      FOR UPDATE
    `;

    let remaining = requested;
    const plan: Array<{ batchId: string; take: Prisma.Decimal }> = [];
    for (const candidate of candidates) {
      if (remaining.lte(0)) break;
      const available = new Prisma.Decimal(candidate.quantityOnHand);
      const take = Prisma.Decimal.min(remaining, available);
      plan.push({ batchId: candidate.id, take });
      remaining = remaining.sub(take);
    }

    if (remaining.gt(0)) {
      const totalAvailable = requested.sub(remaining);
      throw new BadRequestException(
        `Insufficient stock for product ${params.productId}: requested ${requested.toString()}, only ${totalAvailable.toString()} available across ${candidates.length} batch(es) (short by ${remaining.toString()})`,
      );
    }

    const results: InventoryMovementEventPayload[] = [];
    for (const step of plan) {
      await tx.productBatch.update({
        where: { id: step.batchId },
        data: { quantityOnHand: { decrement: step.take } },
      });
      results.push(
        await this.applyMovement(tx, {
          productId: params.productId,
          delta: step.take.negated(),
          type: params.type,
          referenceType: params.referenceType,
          referenceId: params.referenceId,
          userId: params.userId,
          notes: params.notes,
          batchId: step.batchId,
          saleLineId: params.saleLineId,
        }),
      );
    }
    return results;
  }

  /**
   * Void/refund reversal: credits stock back into the exact batches it was
   * originally deducted from, by replaying that sale line's original SALE
   * movements with the delta negated. Scoped by saleLineId (not productId)
   * since a sale can have two lines for the same product.
   */
  async reverseSaleLine(
    tx: TxClient,
    params: ReverseSaleLineParams,
  ): Promise<InventoryMovementEventPayload[]> {
    const originals = await tx.stockMovement.findMany({
      where: { saleLineId: params.saleLineId, type: StockMovementType.SALE },
      orderBy: { createdAt: 'asc' },
    });

    const results: InventoryMovementEventPayload[] = [];
    for (const original of originals) {
      const creditAmount = new Prisma.Decimal(original.quantityDelta).negated();

      // applyMovement only maintains the Inventory aggregate + audit row — it
      // never touches ProductBatch (that's receiveIntoBatch/applyFEFOMovement's
      // job), so the batch credit has to happen here explicitly or the
      // Inventory.quantityOnHand == SUM(ProductBatch.quantityOnHand) invariant
      // breaks the moment a sale with a batchId gets voided/refunded.
      if (original.batchId) {
        await tx.productBatch.update({
          where: { id: original.batchId },
          data: { quantityOnHand: { increment: creditAmount } },
        });
      }

      results.push(
        await this.applyMovement(tx, {
          productId: original.productId,
          delta: creditAmount,
          type: params.newType,
          referenceType: params.newReferenceType,
          referenceId: params.newReferenceId,
          userId: params.userId,
          notes: params.notes,
          batchId: original.batchId,
        }),
      );
    }
    return results;
  }

  emitMovement(payload: InventoryMovementEventPayload) {
    this.eventEmitter.emit(INVENTORY_MOVEMENT_EVENT, payload);
  }

  async listStock() {
    const rows = await this.prisma.inventory.findMany({
      include: { product: { select: { name: true, sku: true } } },
      orderBy: { product: { name: 'asc' } },
    });
    return rows.map((row) => ({
      productId: row.productId,
      productName: row.product.name,
      sku: row.product.sku,
      quantityOnHand: row.quantityOnHand.toString(),
      reorderThreshold: row.reorderThreshold,
      reorderQuantity: row.reorderQuantity,
      updatedAt: row.updatedAt,
    }));
  }

  async getStock(productId: string) {
    const row = await this.prisma.inventory.findUnique({
      where: { productId },
      include: { product: { select: { name: true, sku: true } } },
    });
    if (!row) {
      throw new NotFoundException('No inventory record for this product');
    }
    return {
      productId: row.productId,
      productName: row.product.name,
      sku: row.product.sku,
      quantityOnHand: row.quantityOnHand.toString(),
      reorderThreshold: row.reorderThreshold,
      reorderQuantity: row.reorderQuantity,
      updatedAt: row.updatedAt,
    };
  }

  async listLowStock() {
    const rows = await this.prisma.$queryRaw<
      Array<{
        productId: string;
        productName: string;
        sku: string;
        quantityOnHand: string;
        reorderThreshold: number;
        reorderQuantity: number;
      }>
    >`
      SELECT i."productId" as "productId", p.name as "productName", p.sku as "sku",
             i."quantityOnHand" as "quantityOnHand", i."reorderThreshold" as "reorderThreshold",
             i."reorderQuantity" as "reorderQuantity"
      FROM inventory i
      JOIN products p ON p.id = i."productId"
      WHERE i."quantityOnHand" <= i."reorderThreshold"
      ORDER BY (i."reorderThreshold" - i."quantityOnHand") DESC
    `;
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

  async listBatchesForProduct(productId: string) {
    const rows = await this.prisma.productBatch.findMany({
      where: { productId },
      include: { product: { select: { name: true, sku: true } } },
      orderBy: [{ expiryDate: { sort: 'asc', nulls: 'last' } }, { receivedAt: 'asc' }],
    });
    return rows.map((row) => ({
      id: row.id,
      productId: row.productId,
      productName: row.product.name,
      sku: row.product.sku,
      batchNumber: row.batchNumber,
      expiryDate: row.expiryDate ? row.expiryDate.toISOString() : null,
      quantityOnHand: row.quantityOnHand.toString(),
      receivedAt: row.receivedAt.toISOString(),
      purchaseOrderLineId: row.purchaseOrderLineId,
    }));
  }

  async listExpiringBatches(filters: { withinDays: number; productId?: string }) {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() + filters.withinDays);

    const rows = await this.prisma.productBatch.findMany({
      where: {
        productId: filters.productId,
        quantityOnHand: { gt: 0 },
        expiryDate: { not: null, lte: cutoff },
      },
      include: { product: { select: { name: true, sku: true } } },
      orderBy: { expiryDate: 'asc' },
    });

    const now = Date.now();
    return rows.map((row) => {
      const daysUntilExpiry = row.expiryDate
        ? Math.ceil((row.expiryDate.getTime() - now) / (1000 * 60 * 60 * 24))
        : null;
      return {
        id: row.id,
        productId: row.productId,
        productName: row.product.name,
        sku: row.product.sku,
        batchNumber: row.batchNumber,
        expiryDate: row.expiryDate ? row.expiryDate.toISOString() : null,
        quantityOnHand: row.quantityOnHand.toString(),
        receivedAt: row.receivedAt.toISOString(),
        purchaseOrderLineId: row.purchaseOrderLineId,
        daysUntilExpiry: daysUntilExpiry ?? 0,
      };
    });
  }

  async adjustStock(params: {
    productId: string;
    delta: number;
    reason: string;
    userId: string;
  }) {
    const delta = new Prisma.Decimal(params.delta);

    const results = await this.prisma.$transaction(async (tx) => {
      if (delta.gte(0)) {
        const payload = await this.receiveIntoBatch(tx, {
          productId: params.productId,
          quantity: delta,
          type: StockMovementType.ADJUSTMENT_IN,
          referenceType: 'MANUAL',
          userId: params.userId,
          notes: params.reason,
        });
        return [payload];
      }
      return this.applyFEFOMovement(tx, {
        productId: params.productId,
        quantity: delta.negated(),
        type: StockMovementType.ADJUSTMENT_OUT,
        referenceType: 'MANUAL',
        userId: params.userId,
        notes: params.reason,
      });
    });

    results.forEach((payload) => this.emitMovement(payload));
    return results;
  }

  async updateThresholds(
    productId: string,
    data: { reorderThreshold?: number; reorderQuantity?: number },
  ) {
    const existing = await this.prisma.inventory.findUnique({ where: { productId } });
    if (!existing) {
      throw new NotFoundException('No inventory record for this product');
    }
    return this.prisma.inventory.update({
      where: { productId },
      data,
    });
  }

  async listMovements(filters: { productId?: string; type?: StockMovementType; limit?: number }) {
    const rows = await this.prisma.stockMovement.findMany({
      where: {
        productId: filters.productId,
        type: filters.type,
      },
      include: { product: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: filters.limit ?? 100,
    });
    return rows.map((row) => ({
      id: row.id,
      productId: row.productId,
      productName: row.product.name,
      type: row.type,
      quantityDelta: row.quantityDelta.toString(),
      quantityAfter: row.quantityAfter.toString(),
      referenceType: row.referenceType,
      referenceId: row.referenceId,
      userId: row.userId,
      batchId: row.batchId,
      notes: row.notes,
      createdAt: row.createdAt,
    }));
  }
}
