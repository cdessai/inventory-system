import { IsString, MinLength } from 'class-validator';
import { ChangePasswordDto as ChangePasswordDtoType } from '@inventory/shared-types';

export class ChangePasswordDto implements ChangePasswordDtoType {
  @IsString()
  @MinLength(8)
  password: string;
}
