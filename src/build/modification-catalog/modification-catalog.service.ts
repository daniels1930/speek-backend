import { Injectable } from '@nestjs/common';
import { CreateModificationCatalogDto } from './dto/create-modification-catalog.dto';
import { UpdateModificationCatalogDto } from './dto/update-modification-catalog.dto';

@Injectable()
export class ModificationCatalogService {
  create(createModificationCatalogDto: CreateModificationCatalogDto) {
    return 'This action adds a new modificationCatalog';
  }

  findAll() {
    return `This action returns all modificationCatalog`;
  }

  findOne(id: number) {
    return `This action returns a #${id} modificationCatalog`;
  }

  update(id: number, updateModificationCatalogDto: UpdateModificationCatalogDto) {
    return `This action updates a #${id} modificationCatalog`;
  }

  remove(id: number) {
    return `This action removes a #${id} modificationCatalog`;
  }
}
