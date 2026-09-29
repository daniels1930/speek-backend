import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ModificationPhotos } from '../../entities/modificationphotos.entity';
import { ModificationsService } from '../modifications/modifications.service';

import { CreateModificationPhotoDto } from './dto/create-modification-photo.dto';
import { UpdateModificationPhotoDto } from './dto/update-modification-photo.dto';

@Injectable()
export class ModificationPhotosService {
  constructor(
    @InjectRepository(ModificationPhotos)
    private readonly modificationPhotosRepository: Repository<ModificationPhotos>,
    private modificationsService: ModificationsService,
  ) {}

  // Agrega una foto (antes / después) a una modificación existente
  async create(createModificationPhotoDto: CreateModificationPhotoDto) {
    // findOne lanza NotFoundException si la modificación no existe
    const modification = await this.modificationsService.findOne(
      createModificationPhotoDto.modificationId,
    );

    const newModificationPhoto = this.modificationPhotosRepository.create({
      ...createModificationPhotoDto,
      modification,
    });
    return await this.modificationPhotosRepository.save(newModificationPhoto);
  }

  findAll() {
    return this.modificationPhotosRepository.find({
      relations: {
        modification: true,
      },
    });
  }

  // Fotos de una modificación
  async findByModification(modificationId: number) {
    return await this.modificationPhotosRepository.find({
      where: { modification: { id: String(modificationId) } },
      order: { id: 'ASC' },
    });
  }

  async findOne(id: number) {
    // los ids de las tablas son bigint, TypeORM los maneja como string
    const modificationPhoto = await this.modificationPhotosRepository.findOneBy(
      { id: String(id) },
    );
    if (!modificationPhoto) {
      throw new NotFoundException(`ModificationPhoto with id ${id} not found`);
    }
    return modificationPhoto;
  }

  async update(
    id: number,
    updateModificationPhotoDto: UpdateModificationPhotoDto,
  ) {
    await this.findOne(id);
    await this.modificationPhotosRepository.update(
      id,
      updateModificationPhotoDto,
    );
    return await this.modificationPhotosRepository.findOneBy({
      id: String(id),
    });
  }

  async remove(id: number) {
    const result = await this.modificationPhotosRepository.delete(id);
    if (result.affected) {
      return { id };
    }
    return null;
  }
}
