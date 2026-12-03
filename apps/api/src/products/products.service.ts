import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Category, Inventory, Prisma, Product } from '@prisma/client';
import { CategoryDto, ProductDto, StockMovementType } from '@inventory/shared-types';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { InventoryService } from '../inventory/inventory.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { CreateCategoryDto } from './dto/create-category.dto';

const PRODUCT_CACHE_TTL_SECONDS = 300;

type ProductWithRelations = Product & {
  inventory?: Inventory | null;
  category?: Category | null;
};

export interface ProductFilters {
  page?: number;
  pageSize?: number;
  categoryId?: string;
  isActive?: boolean;
  search?: string;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly inventoryService: InventoryService,
  ) {}

  private toProductDto(product: ProductWithRelations): ProductDto {
    return {
      id: product.id,
      sku: product.sku,
      barcode: product.barcode,
      hsnCode: product.hsnCode,
      name: product.name,
      description: product.description,
      categoryId: product.categoryId,
      category: product.category ? this.toCategoryDto(product.category) : product.category,
      unitOfMeasure: product.unitOfMeasure as ProductDto['unitOfMeasure'],
      costPrice: product.costPrice.toString(),
      sellingPrice: product.sellingPrice.toString(),
      taxRate: product.taxRate.toString(),
      defaultSupplierId: product.defaultSupplierId,
      isActive: product.isActive,
      createdAt: product.createdAt.toISOString(),
      updatedAt: product.updatedAt.toISOString(),
      inventory: product.inventory
        ? {
            quantityOnHand: product.inventory.quantityOnHand.toString(),
            reorderThreshold: product.inventory.reorderThreshold,
            reorderQuantity: product.inventory.reorderQuantity,
          }
        : product.inventory,
    };
  }

  private toCategoryDto(category: Category): CategoryDto {
    return { id: category.id, name: category.name };
  }

  private productIdCacheKey(id: string): string {
    return `product:id:${id}`;
  }

  private productBarcodeCacheKey(barcode: string): string {
    return `product:barcode:${barcode}`;
  }

  private async invalidateProductCache(id: string, barcodes: Array<string | null | undefined>) {
    const keys = [this.productIdCacheKey(id)];
    for (const barcode of barcodes) {
      if (barcode) {
        keys.push(this.productBarcodeCacheKey(barcode));
      }
    }
    if (keys.length > 0) {
      await this.redis.del(...keys);
    }
  }

  async findAll(filters: ProductFilters): Promise<PaginatedResult<ProductDto>> {
    const page = filters.page && filters.page > 0 ? filters.page : 1;
    const pageSize = filters.pageSize && filters.pageSize > 0 ? filters.pageSize : 20;

    const where: Prisma.ProductWhereInput = {};
    if (filters.categoryId) {
      where.categoryId = filters.categoryId;
    }
    if (filters.isActive !== undefined) {
      where.isActive = filters.isActive;
    }
    if (filters.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { sku: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const [total, products] = await this.prisma.$transaction([
      this.prisma.product.count({ where }),
      this.prisma.product.findMany({
        where,
        include: { inventory: true, category: true },
        orderBy: { name: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      data: products.map((product) => this.toProductDto(product)),
      total,
      page,
      pageSize,
      totalPages: pageSize > 0 ? Math.ceil(total / pageSize) : 0,
    };
  }

  async lookupByCode(code: string): Promise<ProductDto> {
    // A cache hit here only ever occurs for an actual barcode (see below),
    // so a SKU search always falls through to the DB — that's fine, it's
    // not the sub-millisecond repeat-scan path a barcode is.
    const cacheKey = this.productBarcodeCacheKey(code);
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      return JSON.parse(cached) as ProductDto;
    }

    const product = await this.prisma.product.findFirst({
      where: { isActive: true, OR: [{ barcode: code }, { sku: code }] },
      include: { inventory: true, category: true },
    });
    if (!product) {
      throw new NotFoundException(`No active product found for barcode/SKU "${code}"`);
    }

    const dto = this.toProductDto(product);
    // Only cache under the product's real barcode key, never under the raw
    // scanned code — a SKU-keyed cache entry wouldn't be invalidated by the
    // stock-movement listener (which only knows the product's real barcode),
    // so it could serve stale stock counts after a sale.
    if (product.barcode) {
      await this.redis.set(
        this.productBarcodeCacheKey(product.barcode),
        JSON.stringify(dto),
        'EX',
        PRODUCT_CACHE_TTL_SECONDS,
      );
    }
    return dto;
  }

  async findOne(id: string): Promise<ProductDto> {
    const cacheKey = this.productIdCacheKey(id);
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      return JSON.parse(cached) as ProductDto;
    }

    const product = await this.prisma.product.findUnique({
      where: { id },
      include: { inventory: true, category: true },
    });
    if (!product) {
      throw new NotFoundException(`Product ${id} not found`);
    }

    const dto = this.toProductDto(product);
    await this.redis.set(cacheKey, JSON.stringify(dto), 'EX', PRODUCT_CACHE_TTL_SECONDS);
    return dto;
  }

  private async findActiveOrThrow(id: string): Promise<ProductWithRelations> {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: { inventory: true, category: true },
    });
    if (!product) {
      throw new NotFoundException(`Product ${id} not found`);
    }
    return product;
  }

  private async assertSkuAndBarcodeAvailable(
    sku: string | undefined,
    barcode: string | undefined,
    excludeId?: string,
  ) {
    const or: Prisma.ProductWhereInput[] = [];
    if (sku) {
      or.push({ sku });
    }
    if (barcode) {
      or.push({ barcode });
    }
    if (or.length === 0) {
      return;
    }

    const conflict = await this.prisma.product.findFirst({
      where: {
        OR: or,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });
    if (conflict) {
      if (sku && conflict.sku === sku) {
        throw new ConflictException(`A product with SKU "${sku}" already exists`);
      }
      throw new ConflictException(`A product with barcode "${barcode}" already exists`);
    }
  }

  async create(dto: CreateProductDto): Promise<ProductDto> {
    await this.assertSkuAndBarcodeAvailable(dto.sku, dto.barcode);

    let movementPayload: Awaited<ReturnType<InventoryService['receiveIntoBatch']>> | null = null;

    const product = await this.prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          sku: dto.sku,
          barcode: dto.barcode,
          hsnCode: dto.hsnCode,
          name: dto.name,
          description: dto.description,
          categoryId: dto.categoryId,
          unitOfMeasure: dto.unitOfMeasure,
          costPrice: dto.costPrice,
          sellingPrice: dto.sellingPrice,
          taxRate: dto.taxRate ?? 0,
          defaultSupplierId: dto.defaultSupplierId,
        },
      });

      // Inventory starts at zero; an opening balance (if any) is then applied
      // through the same batch-tracked path as every other stock-in, so it
      // gets a ProductBatch row and a StockMovement audit entry rather than
      // silently writing quantityOnHand with nothing backing it.
      await tx.inventory.create({
        data: {
          productId: created.id,
          quantityOnHand: 0,
          reorderThreshold: dto.reorderThreshold ?? 10,
          reorderQuantity: dto.reorderQuantity ?? 50,
        },
      });

      if (dto.initialQuantityOnHand && dto.initialQuantityOnHand > 0) {
        movementPayload = await this.inventoryService.receiveIntoBatch(tx, {
          productId: created.id,
          quantity: dto.initialQuantityOnHand,
          type: StockMovementType.ADJUSTMENT_IN,
          referenceType: 'PRODUCT_CREATION',
          notes: 'Opening balance on product creation',
        });
      }

      return tx.product.findUniqueOrThrow({
        where: { id: created.id },
        include: { inventory: true, category: true },
      });
    });

    if (movementPayload) {
      this.inventoryService.emitMovement(movementPayload);
    }

    return this.toProductDto(product);
  }

  async update(id: string, dto: UpdateProductDto): Promise<ProductDto> {
    const existing = await this.findActiveOrThrow(id);
    await this.assertSkuAndBarcodeAvailable(dto.sku, dto.barcode, id);

    const oldBarcode = existing.barcode;

    const updated = await this.prisma.product.update({
      where: { id },
      data: {
        sku: dto.sku,
        barcode: dto.barcode,
        hsnCode: dto.hsnCode,
        name: dto.name,
        description: dto.description,
        categoryId: dto.categoryId,
        unitOfMeasure: dto.unitOfMeasure,
        costPrice: dto.costPrice,
        sellingPrice: dto.sellingPrice,
        taxRate: dto.taxRate,
        defaultSupplierId: dto.defaultSupplierId,
      },
      include: { inventory: true, category: true },
    });

    await this.invalidateProductCache(id, [oldBarcode, updated.barcode]);

    return this.toProductDto(updated);
  }

  async remove(id: string): Promise<ProductDto> {
    const existing = await this.findActiveOrThrow(id);

    const updated = await this.prisma.product.update({
      where: { id },
      data: { isActive: false },
      include: { inventory: true, category: true },
    });

    await this.invalidateProductCache(id, [existing.barcode, updated.barcode]);

    return this.toProductDto(updated);
  }

  async findAllCategories(): Promise<CategoryDto[]> {
    const categories = await this.prisma.category.findMany({ orderBy: { name: 'asc' } });
    return categories.map((category) => this.toCategoryDto(category));
  }

  async createCategory(dto: CreateCategoryDto): Promise<CategoryDto> {
    const existing = await this.prisma.category.findUnique({ where: { name: dto.name } });
    if (existing) {
      throw new ConflictException(`A category named "${dto.name}" already exists`);
    }
    const category = await this.prisma.category.create({ data: { name: dto.name } });
    return this.toCategoryDto(category);
  }
}
