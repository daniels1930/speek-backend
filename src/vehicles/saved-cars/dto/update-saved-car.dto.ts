import { PartialType } from '@nestjs/mapped-types';
import { CreateSavedCarDto } from './create-saved-car.dto';

export class UpdateSavedCarDto extends PartialType(CreateSavedCarDto) {}
