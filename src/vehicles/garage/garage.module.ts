import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Car } from '../../entities/car.entity';
import { Garage } from '../../entities/garage.entity';
import { User } from '../../entities/user.entity';

import { GarageService } from './garage.service';
import { GarageController } from './garage.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Garage, User, Car])],
  controllers: [GarageController],
  providers: [GarageService],
  exports: [GarageService],
})
export class GarageModule {}
