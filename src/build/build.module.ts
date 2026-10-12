import { Module } from '@nestjs/common';

import { ModificationCatalogModule } from './modification-catalog/modification-catalog.module';
import { ModificationsModule } from './modifications/modifications.module';
import { ModificationPhotosModule } from './modification-photos/modification-photos.module';

@Module({
  imports: [
    ModificationCatalogModule,
    ModificationsModule,
    ModificationPhotosModule,
  ],
  exports: [],
})
export class BuildModule {}
