import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { CarPhotos } from '../../entities/carphotos.entity';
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
  async create(createCarPhotoDto: CreateCarPhotoDto) {
    // findOne lanza NotFoundException si el vehículo no existe
    const car = await this.carService.findOne(createCarPhotoDto.carId);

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

  async update(id: number, updateCarPhotoDto: UpdateCarPhotoDto) {
    await this.findOne(id);
    await this.carPhotosRepository.update(id, updateCarPhotoDto);
    return await this.carPhotosRepository.findOneBy({ id: String(id) });
  }

  async remove(id: number) {
    const result = await this.carPhotosRepository.delete(id);
    if (result.affected) {
      return { id };
    }
    return null;
  }
}
