import { IsEmail, IsString, MinLength } from 'class-validator';
import { LoginDto as LoginDtoType } from '@inventory/shared-types';

export class LoginDto implements LoginDtoType {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;
}
