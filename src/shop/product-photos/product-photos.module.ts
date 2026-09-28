import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductPhotosService } from './product-photos.service';
import { ProductPhotosController } from './product-photos.controller';
import { ProductPhotos } from '../../entities/productphotos.entity';
import { Product } from '../../entities/product.entity';

// Product is registered too because, when creating a photo, we must check that the product exists.

@Module({
  imports: [TypeOrmModule.forFeature([ProductPhotos, Product])],
  controllers: [ProductPhotosController],
  providers: [ProductPhotosService],
})
export class ProductPhotosModule {}