import { Module } from '@nestjs/common';
import { VehiclesService } from './vehicles.service';
import { VehiclesController } from './vehicles.controller';
import { CarModule } from './car/car.module';
import { CarPhotosModule } from './car-photos/car-photos.module';
import { GarageModule } from './garage/garage.module';
import { SavedCarsModule } from './saved-cars/saved-cars.module';

@Module({
  controllers: [VehiclesController],
  providers: [VehiclesService],
  imports: [CarModule, CarPhotosModule, GarageModule, SavedCarsModule],
})
export class VehiclesModule {}
