import { IsBoolean, IsEnum, IsOptional, IsString, IsNotEmpty } from 'class-validator';
import { UpdateUserDto as UpdateUserDtoType, Role } from '@inventory/shared-types';

export class UpdateUserDto implements UpdateUserDtoType {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  firstName?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  lastName?: string;

  @IsOptional()
  @IsEnum(Role)
  role?: Role;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
