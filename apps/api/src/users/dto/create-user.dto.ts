import { IsEmail, IsEnum, IsNotEmpty, IsString, MinLength } from 'class-validator';
import { CreateUserDto as CreateUserDtoType, Role } from '@inventory/shared-types';

export class CreateUserDto implements CreateUserDtoType {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsString()
  @IsNotEmpty()
  firstName: string;

  @IsString()
  @IsNotEmpty()
  lastName: string;

  @IsEnum(Role)
  role: Role;
}
