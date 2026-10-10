import {
  IsInt,
  IsNotEmpty,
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
}
