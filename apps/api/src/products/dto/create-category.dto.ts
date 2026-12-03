import { IsNotEmpty, IsString } from 'class-validator';
import { CreateCategoryDto as CreateCategoryDtoType } from '@inventory/shared-types';

export class CreateCategoryDto implements CreateCategoryDtoType {
  @IsString()
  @IsNotEmpty()
  name: string;
}
