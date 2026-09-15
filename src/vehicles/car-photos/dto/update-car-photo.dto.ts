import { PartialType } from '@nestjs/mapped-types';
import { CreateCarPhotoDto } from './create-car-photo.dto';

export class UpdateCarPhotoDto extends PartialType(CreateCarPhotoDto) {}
