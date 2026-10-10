import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Car } from '../../entities/car.entity';
import { Garage } from '../../entities/garage.entity';
import { User } from '../../entities/user.entity';


@Injectable()
export class GarageService {
  constructor(
    @InjectRepository(Garage)
    private readonly garageRepository: Repository<Garage>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Car)
    private readonly carRepository: Repository<Car>,
  ) {}

  // Crea el garage de un usuario. Cada usuario tiene un único garage (relación 1 a 1)
  // El garage es del usuario del token (o se crea solo al registrar su primer vehículo)
  async create(userId: string) {
    const user = await this.userRepository.findOneBy({
      id: userId,
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const alreadyExists = await this.garageRepository.findOne({
      where: { user: { id: user.id } },
    });
    if (alreadyExists) {
      throw new ConflictException('This user already has a garage');
    }

    const newGarage = this.garageRepository.create({ user });
    return await this.garageRepository.save(newGarage);
  }

  // Devuelve todos los garages con su dueño
  findAll() {
    return this.garageRepository.find({
      relations: {
        user: true,
      },
    });
  }

  // Busca un garage por id, trayendo sus vehículos
  async findOne(id: number) {
    // los ids de las tablas son bigint, TypeORM los maneja como string
    const garage = await this.garageRepository.findOne({
      where: { id: String(id) },
      relations: { user: true, cars: true },
    });
    if (!garage) {
      throw new NotFoundException(`Garage with id ${id} not found`);
    }
    return garage;
  }

  // My Garage: el garage de un usuario con todos sus vehículos (el principal primero)
  async findByUser(userId: string) {
    return await this.garageRepository.findOne({
      where: { user: { id: userId } },
      relations: { cars: true },
      order: { cars: { is_principal: 'DESC', created_at: 'ASC' } },
    });
  }

  // No se permite borrar un garage que todavía tiene vehículos
  async remove(id: number, currentUser: User) {
    const garage = await this.garageRepository.findOne({
      where: { id: String(id) },
      relations: { user: true },
    });
    if (!garage) {
      throw new NotFoundException(`Garage with id ${id} not found`);
    }
    if (
      garage.user.id !== currentUser.id &&
      !currentUser.role?.role_permissions?.some(
        (rolePermission) => rolePermission.permission.code === 'moderate_content',
      )
    ) {
      throw new ForbiddenException('Only the owner can perform this action');
    }

    const carsCount = await this.carRepository.count({
      where: { garage: { id: String(id) } },
    });
    if (carsCount > 0) {
      throw new ConflictException(
        'Cannot delete: the garage still has vehicles',
      );
    }

    const result = await this.garageRepository.delete(id);
    // si no borró nada es porque no existía -> 404
    if (!result.affected) {
      throw new NotFoundException(`Garage with id ${id} not found`);
    }
    return { id };
  }
}
