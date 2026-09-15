import { Module } from '@nestjs/common';
import { ModificationPhotosService } from './modification-photos.service';
import { ModificationPhotosController } from './modification-photos.controller';

@Module({
  controllers: [ModificationPhotosController],
  providers: [ModificationPhotosService],
})
export class ModificationPhotosModule {}
