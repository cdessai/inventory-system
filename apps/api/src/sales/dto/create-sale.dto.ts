import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsNumber,
  IsOptional,
  IsPositive,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  CreateSaleDto as CreateSaleDtoType,
  CreateSaleLineDto as CreateSaleLineDtoType,
  PaymentMethod,
} from '@inventory/shared-types';

export class CreateSaleLineDto implements CreateSaleLineDtoType {
  @IsUUID()
  productId: string;

  @IsNumber({ maxDecimalPlaces: 3 })
  @IsPositive()
  quantity: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  lineDiscount?: number;
}

export class CreateSaleDto implements CreateSaleDtoType {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateSaleLineDto)
  lines: CreateSaleLineDto[];

  @IsEnum(PaymentMethod)
  paymentMethod: PaymentMethod;

  @IsOptional()
  @IsNumber()
  @Min(0)
  amountTendered?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  discountTotal?: number;
}
