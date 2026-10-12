import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SavedCars } from '../../entities/savedcars.entity';
import { User } from '../../entities/user.entity';
import { CarModule } from '../car/car.module';

import { SavedCarsService } from './saved-cars.service';
import { SavedCarsController } from './saved-cars.controller';

@Module({
  imports: [TypeOrmModule.forFeature([SavedCars, User]), CarModule],
  controllers: [SavedCarsController],
  providers: [SavedCarsService],
})
export class SavedCarsModule {}
