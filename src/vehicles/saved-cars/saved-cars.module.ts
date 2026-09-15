import { Module } from '@nestjs/common';
import { SavedCarsService } from './saved-cars.service';
import { SavedCarsController } from './saved-cars.controller';

@Module({
  controllers: [SavedCarsController],
  providers: [SavedCarsService],
})
export class SavedCarsModule {}
