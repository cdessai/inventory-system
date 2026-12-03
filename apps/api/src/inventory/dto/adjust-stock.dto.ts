import { IsInt, IsNotEmpty, IsNumber, IsString, IsUUID, Min } from 'class-validator';
import { AdjustStockDto as AdjustStockDtoType } from '@inventory/shared-types';

export class AdjustStockDto implements AdjustStockDtoType {
  @IsUUID()
  productId: string;

  @IsNumber({ maxDecimalPlaces: 3 })
  delta: number;

  @IsString()
  @IsNotEmpty()
  reason: string;
}

export class UpdateThresholdsDto {
  @IsInt()
  @Min(0)
  reorderThreshold?: number;

  @IsInt()
  @Min(0)
  reorderQuantity?: number;
}
