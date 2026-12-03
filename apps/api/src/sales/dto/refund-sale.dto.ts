import { ArrayMinSize, IsArray, IsOptional, IsString, IsUUID, MinLength } from 'class-validator';
import { RefundSaleDto as RefundSaleDtoType } from '@inventory/shared-types';

export class RefundSaleDto implements RefundSaleDtoType {
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID('4', { each: true })
  lineIds?: string[];

  @IsString()
  @MinLength(1)
  reason: string;
}
