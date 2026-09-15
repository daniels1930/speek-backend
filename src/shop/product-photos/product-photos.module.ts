import { Module } from '@nestjs/common';
import { ProductPhotosService } from './product-photos.service';
import { ProductPhotosController } from './product-photos.controller';

@Module({
  controllers: [ProductPhotosController],
  providers: [ProductPhotosService],
})
export class ProductPhotosModule {}
