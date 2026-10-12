import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CarPhotos } from '../../entities/carphotos.entity';
import { CarModule } from '../car/car.module';

import { CarPhotosService } from './car-photos.service';
import { CarPhotosController } from './car-photos.controller';

@Module({
  imports: [TypeOrmModule.forFeature([CarPhotos]), CarModule],
  controllers: [CarPhotosController],
  providers: [CarPhotosService],
})
export class CarPhotosModule {}
