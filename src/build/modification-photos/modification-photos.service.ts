import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ModificationPhotos } from '../../entities/modificationphotos.entity';
import { User } from '../../entities/user.entity';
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
  async create(
    createModificationPhotoDto: CreateModificationPhotoDto,
    currentUser: User,
  ) {
    // findOne lanza NotFoundException si la modificación no existe
    const modification = await this.modificationsService.findOne(
      createModificationPhotoDto.modificationId,
    );
    // solo el dueño del vehículo sube fotos de su build
    if (modification.car.user_id !== currentUser.id) {
      throw new ForbiddenException('Only the owner can perform this action');
    }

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

  // Dueño de la foto = dueño del vehículo de la modificación
  private async ownerOf(id: number) {
    const modificationPhoto = await this.modificationPhotosRepository.findOne({
      where: { id: String(id) },
      relations: { modification: { car: true } },
    });
    if (!modificationPhoto) {
      throw new NotFoundException(`ModificationPhoto with id ${id} not found`);
    }
    return modificationPhoto.modification.car.user_id;
  }

  async update(
    id: number,
    updateModificationPhotoDto: UpdateModificationPhotoDto,
    currentUser: User,
  ) {
    if ((await this.ownerOf(id)) !== currentUser.id) {
      throw new ForbiddenException('Only the owner can perform this action');
    }
    // update() con un objeto vacío lanza error (500): si no llegó nada, se devuelve tal cual
    if (Object.keys(updateModificationPhotoDto).length > 0) {
      await this.modificationPhotosRepository.update(
        id,
        updateModificationPhotoDto,
      );
    }
    return await this.modificationPhotosRepository.findOneBy({
      id: String(id),
    });
  }

  async remove(id: number, currentUser: User) {
    if (
      (await this.ownerOf(id)) !== currentUser.id &&
      !currentUser.role?.role_permissions?.some(
        (rolePermission) => rolePermission.permission.code === 'moderate_content',
      )
    ) {
      throw new ForbiddenException('Only the owner can perform this action');
    }

    await this.modificationPhotosRepository.delete(id);
    return { id };
  }
}
