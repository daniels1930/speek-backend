import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateAnswerDto {
  @IsInt({ message: 'The question id must be an integer' })
  @IsPositive({ message: 'The question id must be a positive number' })
  questionId: number;

  // Quién responde sale del token (cualquier usuario registrado)

  @IsString({ message: 'The answer must be a string' })
  @IsNotEmpty({ message: 'The answer is required' })
  @MaxLength(2000, { message: 'The answer cannot exceed 2000 characters' })
  answerText: string;

  // opcional: responder a otra respuesta de la misma pregunta
  @IsOptional()
  @IsInt({ message: 'The parent answer id must be an integer' })
  @IsPositive({ message: 'The parent answer id must be a positive number' })
  parentId?: number;
}
