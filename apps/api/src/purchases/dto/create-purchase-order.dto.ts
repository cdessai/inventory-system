import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  CreatePurchaseOrderDto as CreatePurchaseOrderDtoType,
  CreatePurchaseOrderLineDto as CreatePurchaseOrderLineDtoType,
} from '@inventory/shared-types';

export class CreatePurchaseOrderLineDto implements CreatePurchaseOrderLineDtoType {
  @IsUUID()
  productId: string;

  @IsNumber({ maxDecimalPlaces: 3 })
  @IsPositive()
  quantityOrdered: number;

  @IsNumber()
  @Min(0)
  unitCost: number;
}

export class CreatePurchaseOrderDto implements CreatePurchaseOrderDtoType {
  @IsUUID()
  supplierId: string;

  @IsOptional()
  @IsDateString()
  expectedAt?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreatePurchaseOrderLineDto)
  lines: CreatePurchaseOrderLineDto[];
}
