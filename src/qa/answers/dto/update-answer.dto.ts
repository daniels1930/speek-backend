import { OmitType, PartialType } from '@nestjs/swagger';

import { CreateAnswerDto } from './create-answer.dto';

// Al editar solo cambia el texto de la respuesta
export class UpdateAnswerDto extends PartialType(
  OmitType(CreateAnswerDto, ['questionId', 'parentId'] as const),
) {}
