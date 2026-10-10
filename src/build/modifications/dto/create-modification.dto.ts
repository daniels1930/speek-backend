import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

import { ModificationStatus } from '../../../entities/modifications.entity';

export class CreateModificationDto {
  @IsInt({ message: 'The vehicle id must be an integer' })
  @IsPositive({ message: 'The vehicle id must be a positive number' })
  carId: number;

  // Tipo de modificación del catálogo: define la categoría y el nombre del producto
  @IsInt({
    message: 'The modification catalog id must be an integer',
  })
  @IsPositive({
    message: 'The modification catalog id must be a positive number',
  })
  modificationCatalogId: number;

  // nombre del producto; si no se manda, se usa el nombre del tipo de catálogo
  @IsOptional()
  @IsString({ message: 'The product name must be a string' })
  @MaxLength(150, { message: 'The product name cannot exceed 150 characters' })
  name?: string;

  @IsOptional()
  @IsString({ message: 'The brand must be a string' })
  @MaxLength(100, { message: 'The brand cannot exceed 100 characters' })
  brand?: string;

  @IsOptional()
  @IsDateString(
    {},
    {
      message: 'The installation date must be a valid date (YYYY-MM-DD)',
    },
  )
  install_date?: string;

  @IsOptional()
  @IsString({ message: 'The description must be a string' })
  @MaxLength(1000, {
    message: 'The description cannot exceed 1000 characters',
  })
  description?: string;

  @IsOptional()
  @IsNumber({}, { message: 'The price must be a number' })
  @Min(0, { message: 'The price cannot be negative' })
  price?: number;

  @IsEnum(ModificationStatus, {
    message: 'The status must be planned or installed',
  })
  status: ModificationStatus;
}
