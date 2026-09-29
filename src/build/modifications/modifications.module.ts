import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Modifications } from '../../entities/modifications.entity';
import { Product } from '../../entities/product.entity';
import { Question } from '../../entities/question.entity';
import { CarModule } from '../../vehicles/car/car.module';
import { ModificationCatalogModule } from '../modification-catalog/modification-catalog.module';

import { ModificationsService } from './modifications.service';
import { ModificationsController } from './modifications.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Modifications, Product, Question]),
    CarModule,
    ModificationCatalogModule,
  ],
  controllers: [ModificationsController],
  providers: [ModificationsService],
  exports: [ModificationsService],
})
export class ModificationsModule {}
