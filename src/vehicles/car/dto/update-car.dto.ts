import { PartialType } from '@nestjs/swagger';

import { CreateCarDto } from './create-car.dto';

// El dueño no viene en el body (sale del token), así que no se puede cambiar al editar
export class UpdateCarDto extends PartialType(CreateCarDto) {}
