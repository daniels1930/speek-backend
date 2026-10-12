import { OmitType, PartialType } from '@nestjs/mapped-types';

import { CreateModificationDto } from './create-modification.dto';

// Una modificación no se puede mover a otro vehículo al editarla
export class UpdateModificationDto extends PartialType(
  OmitType(CreateModificationDto, ['carId'] as const),
) {}
