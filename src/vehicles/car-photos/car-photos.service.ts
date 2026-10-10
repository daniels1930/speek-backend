import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { CarPhotos } from '../../entities/carphotos.entity';
import { User } from '../../entities/user.entity';
import { CarService } from '../car/car.service';

import { CreateCarPhotoDto } from './dto/create-car-photo.dto';
import { UpdateCarPhotoDto } from './dto/update-car-photo.dto';

@Injectable()
export class CarPhotosService {
  constructor(
    @InjectRepository(CarPhotos)
    private readonly carPhotosRepository: Repository<CarPhotos>,
    private carService: CarService,
  ) {}

  // Agrega una foto a la galería de un vehículo existente
  async create(createCarPhotoDto: CreateCarPhotoDto, currentUser: User) {
    // findOne lanza NotFoundException si el vehículo no existe
    const car = await this.carService.findOne(createCarPhotoDto.carId);
    // solo el dueño sube fotos a su galería
    if (car.user_id !== currentUser.id) {
      throw new ForbiddenException('Only the owner can perform this action');
    }

    const newCarPhoto = this.carPhotosRepository.create({
      ...createCarPhotoDto,
      car,
    });
    return await this.carPhotosRepository.save(newCarPhoto);
  }

  findAll() {
    return this.carPhotosRepository.find({
      relations: {
        car: true,
      },
    });
  }

  // Galería de un vehículo
  async findByCar(carId: number) {
    return await this.carPhotosRepository.find({
      where: { car: { id: String(carId) } },
      order: { created_at: 'ASC' },
    });
  }

  async findOne(id: number) {
    const carPhoto = await this.carPhotosRepository.findOneBy({
      id: String(id),
    });
    if (!carPhoto) {
      throw new NotFoundException(`CarPhoto with id ${id} not found`);
    }
    return carPhoto;
  }

  // Busca la foto con su vehículo para saber de quién es
  private async findWithCar(id: number) {
    const carPhoto = await this.carPhotosRepository.findOne({
      where: { id: String(id) },
      relations: { car: true },
    });
    if (!carPhoto) {
      throw new NotFoundException(`CarPhoto with id ${id} not found`);
    }
    return carPhoto;
  }

  async update(
    id: number,
    updateCarPhotoDto: UpdateCarPhotoDto,
    currentUser: User,
  ) {
    const carPhoto = await this.findWithCar(id);
    if (carPhoto.car.user_id !== currentUser.id) {
      throw new ForbiddenException('Only the owner can perform this action');
    }
    // update() con un objeto vacío lanza error (500): si no llegó nada, se devuelve tal cual
    if (Object.keys(updateCarPhotoDto).length > 0) {
      await this.carPhotosRepository.update(id, updateCarPhotoDto);
    }
    return await this.carPhotosRepository.findOneBy({ id: String(id) });
  }

  async remove(id: number, currentUser: User) {
    const carPhoto = await this.findWithCar(id);
    if (
      carPhoto.car.user_id !== currentUser.id &&
      !currentUser.role?.role_permissions?.some(
        (rolePermission) => rolePermission.permission.code === 'moderate_content',
      )
    ) {
      throw new ForbiddenException('Only the owner can perform this action');
    }

    await this.carPhotosRepository.delete(id);
    return { id };
  }
}
