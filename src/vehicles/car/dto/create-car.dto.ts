import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import { CarType } from '../../../entities/car.entity';

export class CreateCarDto {
  @IsUUID('all', { message: 'The user id must be a valid UUID' })
  @IsNotEmpty({
    message: 'The id of the vehicle owner is required',
  })
  userId: string;

  @IsString({ message: 'The vehicle name must be a string' })
  @IsNotEmpty({ message: 'The vehicle name is required' })
  @MaxLength(80, {
    message: 'The vehicle name cannot exceed 80 characters',
  })
  name: string;

  @IsOptional()
  @IsString({ message: 'The description must be a string' })
  @MaxLength(500, { message: 'The description cannot exceed 500 characters' })
  description?: string;

  @IsEnum(CarType, { message: 'The vehicle type must be carro or moto' })
  type: CarType;

  @IsString({ message: 'The brand must be a string' })
  @IsNotEmpty({ message: 'The brand is required' })
  brand: string;

  @IsString({ message: 'The model must be a string' })
  @IsNotEmpty({ message: 'The model is required' })
  model: string;

  @IsOptional()
  @IsString({ message: 'The generation/version must be a string' })
  generation?: string;

  @IsOptional()
  @IsInt({ message: 'The year must be an integer' })
  @Min(1886, { message: 'The year is not valid' })
  @Max(new Date().getFullYear() + 1, {
    message: 'The year cannot be later than next year',
  })
  year?: number;

  @IsOptional()
  @IsString({ message: 'The color must be a string' })
  color?: string;

  @IsOptional()
  @IsString({ message: 'The engine must be a string' })
  motor?: string;

  @IsOptional()
  @IsString({ message: 'The power must be a string' })
  potence?: string;

  @IsOptional()
  @IsString({ message: 'The transmission must be a string' })
  transmission?: string;

  @IsOptional()
  @IsString({ message: 'The drivetrain must be a string' })
  traction?: string;

  @IsOptional()
  @IsInt({ message: 'The mileage must be an integer' })
  @Min(0, { message: 'The mileage cannot be negative' })
  kilometraje?: number;

  @IsOptional()
  @IsUrl({}, { message: 'The main photo must be a valid URL' })
  photo?: string;
}
