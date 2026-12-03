import {
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';
import { GST_SLABS, UnitOfMeasure } from '@inventory/shared-types';
import { CreateProductDto as CreateProductDtoType } from '@inventory/shared-types';

export class CreateProductDto implements CreateProductDtoType {
  @IsString()
  @IsNotEmpty()
  sku: string;

  @IsOptional()
  @IsString()
  barcode?: string;

  @IsOptional()
  @IsString()
  hsnCode?: string;

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @IsEnum(UnitOfMeasure)
  unitOfMeasure: UnitOfMeasure;

  @IsNumber()
  @Min(0)
  costPrice: number;

  @IsNumber()
  @Min(0)
  sellingPrice: number;

  @IsOptional()
  @IsIn(GST_SLABS)
  taxRate?: number;

  @IsOptional()
  @IsUUID()
  defaultSupplierId?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  initialQuantityOnHand?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  reorderThreshold?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  reorderQuantity?: number;
}
