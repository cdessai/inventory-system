import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, SaleStatus as PrismaSaleStatus } from '@prisma/client';
import {
  AuthUserDto,
  PaymentMethod,
  Role,
  SaleDto,
  SaleStatus,
  StockMovementType,
} from '@inventory/shared-types';
import { PrismaService } from '../prisma/prisma.service';
import { InventoryService } from '../inventory/inventory.service';
import { InventoryMovementEventPayload } from '../events/inventory.events';
import { CreateSaleDto } from './dto/create-sale.dto';
import { RefundSaleDto } from './dto/refund-sale.dto';

const saleWithRelations = Prisma.validator<Prisma.SaleDefaultArgs>()({
  include: {
    cashier: { select: { firstName: true, lastName: true } },
    lines: { include: { product: { select: { name: true, hsnCode: true } } } },
  },
});

type SaleWithRelations = Prisma.SaleGetPayload<typeof saleWithRelations>;

@Injectable()
export class SalesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly inventoryService: InventoryService,
  ) {}

  /**
   * RCPT-{YYYYMMDD}-{4-digit sequential for that UTC calendar day}.
   * Must be called with the transaction client so the count-then-create is
   * consistent with the rest of the sale write; a receiptNumber collision
   * under concurrent checkouts is caught by the DB unique constraint and
   * simply fails/retries the request, which is an acceptable simplification.
   */
  private async generateReceiptNumber(tx: Prisma.TransactionClient): Promise<string> {
    const now = new Date();
    const startOfDay = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );
    const startOfNextDay = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1),
    );

    const count = await tx.sale.count({
      where: { createdAt: { gte: startOfDay, lt: startOfNextDay } },
    });

    const datePart = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}${String(
      now.getUTCDate(),
    ).padStart(2, '0')}`;
    const sequencePart = String(count + 1).padStart(4, '0');
    return `RCPT-${datePart}-${sequencePart}`;
  }

  private isSameUtcCalendarDay(a: Date, b: Date): boolean {
    return (
      a.getUTCFullYear() === b.getUTCFullYear() &&
      a.getUTCMonth() === b.getUTCMonth() &&
      a.getUTCDate() === b.getUTCDate()
    );
  }

  private mapSale(sale: SaleWithRelations): SaleDto {
    return {
      id: sale.id,
      receiptNumber: sale.receiptNumber,
      cashierId: sale.cashierId,
      cashierName: `${sale.cashier.firstName} ${sale.cashier.lastName}`,
      status: sale.status as unknown as SaleStatus,
      subtotal: sale.subtotal.toString(),
      taxTotal: sale.taxTotal.toString(),
      cgstTotal: sale.cgstTotal.toString(),
      sgstTotal: sale.sgstTotal.toString(),
      discountTotal: sale.discountTotal.toString(),
      grandTotal: sale.grandTotal.toString(),
      paymentMethod: sale.paymentMethod as unknown as PaymentMethod,
      amountTendered: sale.amountTendered !== null ? sale.amountTendered.toString() : null,
      changeGiven: sale.changeGiven !== null ? sale.changeGiven.toString() : null,
      createdAt: sale.createdAt.toISOString(),
      lines: sale.lines.map((line) => ({
        id: line.id,
        productId: line.productId,
        productName: line.product.name,
        hsnCode: line.product.hsnCode,
        quantity: line.quantity.toString(),
        unitPrice: line.unitPrice.toString(),
        lineDiscount: line.lineDiscount.toString(),
        lineTotal: line.lineTotal.toString(),
        cgstAmount: line.cgstAmount.toString(),
        sgstAmount: line.sgstAmount.toString(),
      })),
    };
  }

  async create(dto: CreateSaleDto, currentUser: AuthUserDto): Promise<SaleDto> {
    const productIds = [...new Set(dto.lines.map((line) => line.productId))];

    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
    });
    const productsById = new Map(products.map((p) => [p.id, p]));

    for (const productId of productIds) {
      const product = productsById.get(productId);
      if (!product) {
        throw new BadRequestException(`Product ${productId} does not exist`);
      }
      if (!product.isActive) {
        throw new BadRequestException(`Product ${product.name} (${product.sku}) is not active`);
      }
    }

    // Best-effort pre-check for a clearer error before opening the transaction.
    // The authoritative, race-safe guard is InventoryService.applyFEFOMovement inside
    // the transaction below, so this is purely a UX nicety, not a correctness gate.
    const requestedQtyByProduct = new Map<string, Prisma.Decimal>();
    for (const line of dto.lines) {
      requestedQtyByProduct.set(
        line.productId,
        (requestedQtyByProduct.get(line.productId) ?? new Prisma.Decimal(0)).add(line.quantity),
      );
    }
    const inventories = await this.prisma.inventory.findMany({
      where: { productId: { in: productIds } },
    });
    const inventoryByProduct = new Map(inventories.map((i) => [i.productId, i]));
    for (const [productId, requestedQty] of requestedQtyByProduct) {
      const inventory = inventoryByProduct.get(productId);
      const product = productsById.get(productId)!;
      if (!inventory || inventory.quantityOnHand.lt(requestedQty)) {
        throw new BadRequestException(
          `Insufficient stock for ${product.name} (${product.sku}): have ${
            inventory?.quantityOnHand ?? 0
          }, requested ${requestedQty}`,
        );
      }
    }

    // Compute line/sale totals with Decimal for exact money math. GST is
    // rounded per line (matching how real Indian invoices reconcile tax),
    // then split evenly into CGST/SGST — this is an intra-state-only system
    // (no customer billing address / multi-location), so IGST never applies;
    // every sale's GST is split 50/50 into CGST + SGST. SGST absorbs the
    // 1-paisa rounding remainder so cgstAmount + sgstAmount always exactly
    // equals that line's rounded tax.
    const lineComputations = dto.lines.map((line) => {
      const product = productsById.get(line.productId)!;
      const unitPrice = product.sellingPrice;
      const lineDiscount = new Prisma.Decimal(line.lineDiscount ?? 0);
      const lineTotal = unitPrice
        .mul(line.quantity)
        .sub(lineDiscount)
        .toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
      const lineTaxAmount = lineTotal
        .mul(product.taxRate)
        .div(100)
        .toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
      const cgstAmount = lineTaxAmount.div(2).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
      const sgstAmount = lineTaxAmount.sub(cgstAmount);
      return { line, product, unitPrice, lineDiscount, lineTotal, lineTaxAmount, cgstAmount, sgstAmount };
    });

    const subtotal = lineComputations.reduce(
      (sum, c) => sum.add(c.lineTotal),
      new Prisma.Decimal(0),
    );
    const taxTotal = lineComputations.reduce(
      (sum, c) => sum.add(c.lineTaxAmount),
      new Prisma.Decimal(0),
    );
    const cgstTotal = lineComputations.reduce(
      (sum, c) => sum.add(c.cgstAmount),
      new Prisma.Decimal(0),
    );
    const sgstTotal = lineComputations.reduce(
      (sum, c) => sum.add(c.sgstAmount),
      new Prisma.Decimal(0),
    );
    const discountTotal = new Prisma.Decimal(dto.discountTotal ?? 0);
    const grandTotal = subtotal
      .add(taxTotal)
      .sub(discountTotal)
      .toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);

    let amountTendered: Prisma.Decimal | null = null;
    let changeGiven: Prisma.Decimal | null = null;
    if (dto.paymentMethod === PaymentMethod.CASH) {
      if (dto.amountTendered === undefined || dto.amountTendered === null) {
        throw new BadRequestException('amountTendered is required for CASH payments');
      }
      amountTendered = new Prisma.Decimal(dto.amountTendered);
      if (amountTendered.lt(grandTotal)) {
        throw new BadRequestException(
          `amountTendered (${amountTendered.toString()}) is less than grandTotal (${grandTotal.toString()})`,
        );
      }
      changeGiven = amountTendered.sub(grandTotal);
    }

    const movementPayloads: InventoryMovementEventPayload[] = [];

    const sale = await this.prisma.$transaction(async (tx) => {
      const receiptNumber = await this.generateReceiptNumber(tx);

      const createdSale = await tx.sale.create({
        data: {
          receiptNumber,
          cashierId: currentUser.id,
          status: PrismaSaleStatus.COMPLETED,
          subtotal,
          taxTotal,
          cgstTotal,
          sgstTotal,
          discountTotal,
          grandTotal,
          paymentMethod: dto.paymentMethod,
          amountTendered,
          changeGiven,
          lines: {
            create: lineComputations.map((c) => ({
              productId: c.line.productId,
              quantity: c.line.quantity,
              unitPrice: c.unitPrice,
              lineDiscount: c.lineDiscount,
              lineTotal: c.lineTotal,
              cgstAmount: c.cgstAmount,
              sgstAmount: c.sgstAmount,
            })),
          },
        },
        ...saleWithRelations,
      });

      for (const line of createdSale.lines) {
        const payloads = await this.inventoryService.applyFEFOMovement(tx, {
          productId: line.productId,
          quantity: line.quantity,
          type: StockMovementType.SALE,
          referenceType: 'SALE',
          referenceId: createdSale.id,
          userId: currentUser.id,
          saleLineId: line.id,
        });
        movementPayloads.push(...payloads);
      }

      return createdSale;
    });

    for (const payload of movementPayloads) {
      this.inventoryService.emitMovement(payload);
    }

    return this.mapSale(sale);
  }

  async findAll(filters: { from?: string; to?: string; cashierId?: string }): Promise<SaleDto[]> {
    const where: Prisma.SaleWhereInput = {};
    if (filters.from || filters.to) {
      where.createdAt = {
        ...(filters.from ? { gte: new Date(filters.from) } : {}),
        ...(filters.to ? { lte: new Date(filters.to) } : {}),
      };
    }
    if (filters.cashierId) {
      where.cashierId = filters.cashierId;
    }

    const sales = await this.prisma.sale.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      ...saleWithRelations,
    });
    return sales.map((sale) => this.mapSale(sale));
  }

  private async findSaleOrThrow(id: string): Promise<SaleWithRelations> {
    const sale = await this.prisma.sale.findUnique({
      where: { id },
      ...saleWithRelations,
    });
    if (!sale) {
      throw new NotFoundException(`Sale ${id} not found`);
    }
    return sale;
  }

  async findOne(id: string, currentUser: AuthUserDto): Promise<SaleDto> {
    const sale = await this.findSaleOrThrow(id);
    if (currentUser.role === Role.CASHIER && sale.cashierId !== currentUser.id) {
      throw new ForbiddenException('You may only view your own sales');
    }
    return this.mapSale(sale);
  }

  async void(id: string, currentUser: AuthUserDto): Promise<SaleDto> {
    const sale = await this.findSaleOrThrow(id);

    if (sale.status !== PrismaSaleStatus.COMPLETED) {
      throw new BadRequestException('Only completed sales can be voided');
    }
    if (!this.isSameUtcCalendarDay(sale.createdAt, new Date())) {
      throw new BadRequestException('Sales can only be voided on the day they were made');
    }

    const movementPayloads: InventoryMovementEventPayload[] = [];

    const updatedSale = await this.prisma.$transaction(async (tx) => {
      // Flip the status first, conditioned on it still being COMPLETED. This is
      // the atomic race guard: if two void/refund requests for the same sale
      // race each other, only one UPDATE ... WHERE status = 'COMPLETED' can
      // match, so only one transaction ever proceeds to move stock.
      const guarded = await tx.sale.updateMany({
        where: { id: sale.id, status: PrismaSaleStatus.COMPLETED },
        data: { status: PrismaSaleStatus.VOIDED },
      });
      if (guarded.count === 0) {
        throw new BadRequestException('Only completed sales can be voided');
      }

      for (const line of sale.lines) {
        const payloads = await this.inventoryService.reverseSaleLine(tx, {
          saleLineId: line.id,
          newType: StockMovementType.ADJUSTMENT_IN,
          newReferenceType: 'SALE_VOID',
          newReferenceId: sale.id,
          userId: currentUser.id,
        });
        movementPayloads.push(...payloads);
      }

      return tx.sale.findUniqueOrThrow({
        where: { id: sale.id },
        ...saleWithRelations,
      });
    });

    for (const payload of movementPayloads) {
      this.inventoryService.emitMovement(payload);
    }

    return this.mapSale(updatedSale);
  }

  async refund(id: string, dto: RefundSaleDto, currentUser: AuthUserDto): Promise<SaleDto> {
    const sale = await this.findSaleOrThrow(id);

    if (sale.status !== PrismaSaleStatus.COMPLETED) {
      throw new BadRequestException('Only completed sales can be refunded');
    }

    let targetLines = sale.lines;
    if (dto.lineIds && dto.lineIds.length > 0) {
      const saleLineIds = new Set(sale.lines.map((line) => line.id));
      const unknownIds = dto.lineIds.filter((lineId) => !saleLineIds.has(lineId));
      if (unknownIds.length > 0) {
        throw new BadRequestException(
          `Line(s) ${unknownIds.join(', ')} do not belong to sale ${sale.id}`,
        );
      }
      const requestedIds = new Set(dto.lineIds);
      targetLines = sale.lines.filter((line) => requestedIds.has(line.id));
    }

    const movementPayloads: InventoryMovementEventPayload[] = [];

    const updatedSale = await this.prisma.$transaction(async (tx) => {
      // Same atomic race guard as void(): only one concurrent void/refund on
      // this sale can win the conditional status flip.
      const guarded = await tx.sale.updateMany({
        where: { id: sale.id, status: PrismaSaleStatus.COMPLETED },
        data: { status: PrismaSaleStatus.REFUNDED },
      });
      if (guarded.count === 0) {
        throw new BadRequestException('Only completed sales can be refunded');
      }

      for (const line of targetLines) {
        const payloads = await this.inventoryService.reverseSaleLine(tx, {
          saleLineId: line.id,
          newType: StockMovementType.RETURN_IN,
          newReferenceType: 'SALE_REFUND',
          newReferenceId: sale.id,
          userId: currentUser.id,
          notes: dto.reason,
        });
        movementPayloads.push(...payloads);
      }

      return tx.sale.findUniqueOrThrow({
        where: { id: sale.id },
        ...saleWithRelations,
      });
    });

    for (const payload of movementPayloads) {
      this.inventoryService.emitMovement(payload);
    }

    return this.mapSale(updatedSale);
  }
}
