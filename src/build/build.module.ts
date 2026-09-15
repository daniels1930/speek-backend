import { Module } from '@nestjs/common';
import { BuildService } from './build.service';
import { BuildController } from './build.controller';
import { ModificationCatalogModule } from './modification-catalog/modification-catalog.module';
import { ModificationsModule } from './modifications/modifications.module';
import { ModificationPhotosModule } from './modification-photos/modification-photos.module';

@Module({
  controllers: [BuildController],
  providers: [BuildService],
  imports: [ModificationCatalogModule, ModificationsModule, ModificationPhotosModule],
})
export class BuildModule {}
