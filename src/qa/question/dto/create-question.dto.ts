import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateQuestionDto {
  @IsInt({ message: 'The vehicle id must be an integer' })
  @IsPositive({ message: 'The vehicle id must be a positive number' })
  carId: number;

  // Quién pregunta sale del token (cualquier usuario registrado)

  @IsString({ message: 'The title must be a string' })
  @IsNotEmpty({ message: 'The title is required' })
  @MaxLength(150, { message: 'The title cannot exceed 150 characters' })
  titulo: string;

  @IsString({ message: 'The question must be a string' })
  @IsNotEmpty({ message: 'The question is required' })
  @MaxLength(2000, { message: 'The question cannot exceed 2000 characters' })
  questionText: string;

  // opcional, vincula la pregunta a una modificación del build de ese vehículo
  @IsOptional()
  @IsInt({ message: 'The modification id must be an integer' })
  @IsPositive({ message: 'The modification id must be a positive number' })
  modificationId?: number;
}
