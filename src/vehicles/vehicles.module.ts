import { Module } from '@nestjs/common';

import { CarModule } from './car/car.module';
import { CarPhotosModule } from './car-photos/car-photos.module';
import { GarageModule } from './garage/garage.module';
import { SavedCarsModule } from './saved-cars/saved-cars.module';

@Module({
  imports: [CarModule, CarPhotosModule, GarageModule, SavedCarsModule],
  exports: [],
})
export class VehiclesModule {}
