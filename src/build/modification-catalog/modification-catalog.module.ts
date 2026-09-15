import { Module } from '@nestjs/common';
import { ModificationCatalogService } from './modification-catalog.service';
import { ModificationCatalogController } from './modification-catalog.controller';

@Module({
  controllers: [ModificationCatalogController],
  providers: [ModificationCatalogService],
})
export class ModificationCatalogModule {}
