import { Type } from 'class-transformer';
import { IsArray, IsDateString, IsOptional, IsString, ValidateNested } from 'class-validator';
import { UpdatePurchaseOrderDto as UpdatePurchaseOrderDtoType } from '@inventory/shared-types';
import { CreatePurchaseOrderLineDto } from './create-purchase-order.dto';

export class UpdatePurchaseOrderDto implements UpdatePurchaseOrderDtoType {
  @IsOptional()
  @IsDateString()
  expectedAt?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreatePurchaseOrderLineDto)
  lines?: CreatePurchaseOrderLineDto[];
}
