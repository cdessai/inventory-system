import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { CreateSupplierDto as CreateSupplierDtoType } from '@inventory/shared-types';

export class CreateSupplierDto implements CreateSupplierDtoType {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsOptional()
  @IsString()
  contactPerson?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  address?: string;
}
