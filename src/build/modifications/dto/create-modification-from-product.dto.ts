import {
  IsInt,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
} from 'class-validator';

// Agregar al build un producto del Shop. El precio y la descripción se toman del producto
export class CreateModificationFromProductDto {
  @IsInt({ message: 'The vehicle id must be an integer' })
  @IsPositive({ message: 'The vehicle id must be a positive number' })
  carId: number;

  @IsInt({ message: 'The product id must be an integer' })
  @IsPositive({ message: 'The product id must be a positive number' })
  productId: number;

  // Opcional: si no se manda, se deduce de la categoría del producto
  @IsOptional()
  @IsInt({
    message: 'The modification catalog id must be an integer',
  })
  @IsPositive({
    message: 'The modification catalog id must be a positive number',
  })
  modificationCatalogId?: number;

  @IsOptional()
  @IsString({ message: 'The brand must be a string' })
  @MaxLength(100, { message: 'The brand cannot exceed 100 characters' })
  brand?: string;
}
