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
  ValidateNested,
} from 'class-validator';
import {
  ReceivePurchaseOrderDto as ReceivePurchaseOrderDtoType,
  ReceivePurchaseOrderLineDto as ReceivePurchaseOrderLineDtoType,
} from '@inventory/shared-types';

export class ReceivePurchaseOrderLineDto implements ReceivePurchaseOrderLineDtoType {
  @IsUUID()
  purchaseOrderLineId: string;

  @IsNumber({ maxDecimalPlaces: 3 })
  @IsPositive()
  quantityReceived: number;

  @IsOptional()
  @IsString()
  batchNumber?: string;

  @IsOptional()
  @IsDateString()
  expiryDate?: string;
}

export class ReceivePurchaseOrderDto implements ReceivePurchaseOrderDtoType {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ReceivePurchaseOrderLineDto)
  lines: ReceivePurchaseOrderLineDto[];
}
