import { OmitType, PartialType } from '@nestjs/mapped-types';

import { CreateCarDto } from './create-car.dto';

// El dueño del vehículo no se puede cambiar al editarlo
export class UpdateCarDto extends PartialType(
  OmitType(CreateCarDto, ['userId'] as const),
) {}
