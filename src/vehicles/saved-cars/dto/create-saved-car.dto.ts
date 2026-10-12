import { IsEnum, IsInt, IsOptional, IsPositive } from 'class-validator';

import { SavedCarsContext } from '../../../entities/savedcars.entity';

export class CreateSavedCarDto {
  // el usuario sale del token (req.user)
  @IsInt({ message: 'The vehicle id must be an integer' })
  @IsPositive({ message: 'The vehicle id must be a positive number' })
  carId: number;

  @IsOptional()
  @IsEnum(SavedCarsContext, {
    message: 'The context must be favorite, dream_garage or following',
  })
  context?: SavedCarsContext;
}
