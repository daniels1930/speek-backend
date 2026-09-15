import { Injectable } from '@nestjs/common';
import { CreateModificationPhotoDto } from './dto/create-modification-photo.dto';
import { UpdateModificationPhotoDto } from './dto/update-modification-photo.dto';

@Injectable()
export class ModificationPhotosService {
  create(createModificationPhotoDto: CreateModificationPhotoDto) {
    return 'This action adds a new modificationPhoto';
  }

  findAll() {
    return `This action returns all modificationPhotos`;
  }

  findOne(id: number) {
    return `This action returns a #${id} modificationPhoto`;
  }

  update(id: number, updateModificationPhotoDto: UpdateModificationPhotoDto) {
    return `This action updates a #${id} modificationPhoto`;
  }

  remove(id: number) {
    return `This action removes a #${id} modificationPhoto`;
  }
}
