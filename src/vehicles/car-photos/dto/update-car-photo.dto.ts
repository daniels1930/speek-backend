import { OmitType, PartialType } from '@nestjs/mapped-types';

import { CreateCarPhotoDto } from './create-car-photo.dto';

// Una foto no se puede mover a otro vehículo, solo cambiar su URL
export class UpdateCarPhotoDto extends PartialType(
  OmitType(CreateCarPhotoDto, ['carId'] as const),
) {}
