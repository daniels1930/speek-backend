import { PartialType } from '@nestjs/swagger';
import { CreateModificationCatalogDto } from './create-modification-catalog.dto';

export class UpdateModificationCatalogDto extends PartialType(
  CreateModificationCatalogDto,
) {}
