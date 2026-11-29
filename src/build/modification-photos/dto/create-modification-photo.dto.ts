import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsUrl,
} from 'class-validator';

import { ModificationPhotoType } from '../../../entities/modificationphotos.entity';

export class CreateModificationPhotoDto {
  @IsInt({ message: 'The modification id must be an integer' })
  @IsPositive({
    message: 'The modification id must be a positive number',
  })
  modificationId: number;

  @IsUrl({ require_tld: false }, { message: 'The photo must be a valid URL' })
  @IsNotEmpty({ message: 'The photo URL is required' })
  photo_url: string;

  // Fotos de antes / después de la modificación
  @IsOptional()
  @IsEnum(ModificationPhotoType, {
    message: 'The photo type must be before or after',
  })
  photo_type?: ModificationPhotoType;
}
