import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsUUID,
} from 'class-validator';

import { SavedCarsContext } from '../../../entities/savedcars.entity';

export class CreateSavedCarDto {
  @IsUUID('all', { message: 'The user id must be a valid UUID' })
  @IsNotEmpty({ message: 'The user id is required' })
  userId: string;

  @IsInt({ message: 'The vehicle id must be an integer' })
  @IsPositive({ message: 'The vehicle id must be a positive number' })
  carId: number;

  @IsOptional()
  @IsEnum(SavedCarsContext, {
    message: 'The context must be favorite or dream_garage',
  })
  context?: SavedCarsContext;
}
