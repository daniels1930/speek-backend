import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ModificationPhotos } from '../../entities/modificationphotos.entity';
import { ModificationsModule } from '../modifications/modifications.module';

import { ModificationPhotosService } from './modification-photos.service';
import { ModificationPhotosController } from './modification-photos.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([ModificationPhotos]),
    ModificationsModule,
  ],
  controllers: [ModificationPhotosController],
  providers: [ModificationPhotosService],
})
export class ModificationPhotosModule {}
