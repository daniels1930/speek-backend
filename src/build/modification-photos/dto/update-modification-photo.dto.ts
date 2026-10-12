import { OmitType, PartialType } from '@nestjs/swagger';

import { CreateModificationPhotoDto } from './create-modification-photo.dto';

// Una foto no se puede mover a otra modificación, solo cambiar su URL o tipo
export class UpdateModificationPhotoDto extends PartialType(
  OmitType(CreateModificationPhotoDto, ['modificationId'] as const),
) {}
