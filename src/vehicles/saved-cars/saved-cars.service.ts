import { Injectable } from '@nestjs/common';
import { CreateSavedCarDto } from './dto/create-saved-car.dto';
import { UpdateSavedCarDto } from './dto/update-saved-car.dto';

@Injectable()
export class SavedCarsService {
  create(createSavedCarDto: CreateSavedCarDto) {
    return 'This action adds a new savedCar';
  }

  findAll() {
    return `This action returns all savedCars`;
  }

  findOne(id: number) {
    return `This action returns a #${id} savedCar`;
  }

  update(id: number, updateSavedCarDto: UpdateSavedCarDto) {
    return `This action updates a #${id} savedCar`;
  }

  remove(id: number) {
    return `This action removes a #${id} savedCar`;
  }
}
