import { Injectable } from '@nestjs/common';
import { CreateCarPhotoDto } from './dto/create-car-photo.dto';
import { UpdateCarPhotoDto } from './dto/update-car-photo.dto';

@Injectable()
export class CarPhotosService {
  create(createCarPhotoDto: CreateCarPhotoDto) {
    return 'This action adds a new carPhoto';
  }

  findAll() {
    return `This action returns all carPhotos`;
  }

  findOne(id: number) {
    return `This action returns a #${id} carPhoto`;
  }

  update(id: number, updateCarPhotoDto: UpdateCarPhotoDto) {
    return `This action updates a #${id} carPhoto`;
  }

  remove(id: number) {
    return `This action removes a #${id} carPhoto`;
  }
}
