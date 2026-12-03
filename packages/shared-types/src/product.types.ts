import { UnitOfMeasure } from './enums';

export interface CategoryDto {
  id: string;
  name: string;
}

export interface CreateCategoryDto {
  name: string;
}

export interface ProductDto {
  id: string;
  sku: string;
  barcode: string | null;
  hsnCode: string | null;
  name: string;
  description: string | null;
  categoryId: string | null;
  category?: CategoryDto | null;
  unitOfMeasure: UnitOfMeasure;
  costPrice: string;
  sellingPrice: string;
  taxRate: string;
  defaultSupplierId: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  inventory?: {
    quantityOnHand: string;
    reorderThreshold: number;
    reorderQuantity: number;
  } | null;
}

export interface CreateProductDto {
  sku: string;
  barcode?: string;
  hsnCode?: string;
  name: string;
  description?: string;
  categoryId?: string;
  unitOfMeasure: UnitOfMeasure;
  costPrice: number;
  sellingPrice: number;
  taxRate?: number;
  defaultSupplierId?: string;
  initialQuantityOnHand?: number;
  reorderThreshold?: number;
  reorderQuantity?: number;
}

export type UpdateProductDto = Partial<CreateProductDto>;
