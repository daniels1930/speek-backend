import { PartialType } from '@nestjs/mapped-types';
import { CreateModificationCatalogDto } from './create-modification-catalog.dto';

export class UpdateModificationCatalogDto extends PartialType(
  CreateModificationCatalogDto,
) {}
