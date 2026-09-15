import { PartialType } from '@nestjs/mapped-types';
import { CreateModificationPhotoDto } from './create-modification-photo.dto';

export class UpdateModificationPhotoDto extends PartialType(CreateModificationPhotoDto) {}
