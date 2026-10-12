import { OmitType, PartialType } from '@nestjs/mapped-types';

import { CreateQuestionDto } from './create-question.dto';

// Al editar solo cambia el texto: no se puede mover la pregunta a otro vehículo
// ni cambiar la modificación a la que está vinculada
export class UpdateQuestionDto extends PartialType(
  OmitType(CreateQuestionDto, ['carId', 'modificationId'] as const),
) {}
