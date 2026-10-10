import { OmitType, PartialType } from '@nestjs/mapped-types';

import { CreateAnswerDto } from './create-answer.dto';

// Al editar solo cambia el texto de la respuesta
export class UpdateAnswerDto extends PartialType(
  OmitType(CreateAnswerDto, ['questionId'] as const),
) {}
