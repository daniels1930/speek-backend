import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ModificationCatalog } from '../../entities/modificationcatalog.entity';
import { Modifications } from '../../entities/modifications.entity';

import { ModificationCatalogService } from './modification-catalog.service';
import { ModificationCatalogController } from './modification-catalog.controller';

@Module({
  imports: [TypeOrmModule.forFeature([ModificationCatalog, Modifications])],
  controllers: [ModificationCatalogController],
  providers: [ModificationCatalogService],
  exports: [ModificationCatalogService],
})
export class ModificationCatalogModule {}
