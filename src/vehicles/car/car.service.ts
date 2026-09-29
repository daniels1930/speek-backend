import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, ILike, Repository } from 'typeorm';

import { Car, CarType } from '../../entities/car.entity';
import { Post } from '../../entities/post.entity';
import { Question } from '../../entities/question.entity';
import { User } from '../../entities/user.entity';
import { GarageService } from '../garage/garage.service';

import { CreateCarDto } from './dto/create-car.dto';
import { UpdateCarDto } from './dto/update-car.dto';

@Injectable()
export class CarService {
  constructor(
    @InjectRepository(Car)
    private readonly carRepository: Repository<Car>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Question)
    private readonly questionRepository: Repository<Question>,
    @InjectRepository(Post)
    private readonly postRepository: Repository<Post>,
    private garageService: GarageService,
    private dataSource: DataSource,
  ) {}

  // Registra un vehículo en el garage de un usuario
  async create(createCarDto: CreateCarDto) {
    const user = await this.userRepository.findOneBy({
      id: createCarDto.userId,
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // La tracción solo aplica para carros
    if (createCarDto.type === CarType.Moto && createCarDto.traction) {
      throw new BadRequestException('Traction only applies to cars');
    }

    // Si el usuario todavía no tiene garage, se le crea al registrar su primer vehículo
    const garage =
      (await this.garageService.findByUser(user.id)) ??
      (await this.garageService.create({ userId: user.id }));

    const newCar = this.carRepository.create({
      ...createCarDto,
      user,
      garage,
    });
    return await this.carRepository.save(newCar);
  }

  // Devuelve todos los vehículos con su dueño
  findAll() {
    return this.carRepository.find({
      relations: {
        user: true,
      },
    });
  }

  // Perfil del vehículo: foto, galería, propietario, specs y build
  async findOne(id: number) {
    // los ids de las tablas son bigint, TypeORM los maneja como string
    const car = await this.carRepository.findOne({
      where: { id: String(id) },
      relations: {
        user: true,
        photos: true,
        modifications: {
          modification_catalog: true,
        },
      },
    });
    if (!car) {
      throw new NotFoundException(`Car with id ${id} not found`);
    }
    return car;
  }

  // Todos los vehículos de un usuario, el principal primero
  async findByUser(userId: string) {
    return await this.carRepository.find({
      where: { user: { id: userId } },
      order: { is_principal: 'DESC', created_at: 'ASC' },
    });
  }

  // Buscar / filtrar vehículos por tipo (carro o moto), marca y texto libre (marca o modelo)
  async findWithFilters(filters: {
    type?: CarType;
    brand?: string;
    text?: string;
  }) {
    const where: any = {};

    if (filters.type) {
      where.type = filters.type;
    }
    if (filters.brand) {
      where.brand = ILike(`%${filters.brand}%`);
    }

    // el texto libre busca en la marca O en el modelo (array de where = OR)
    if (filters.text) {
      return await this.carRepository.find({
        where: [
          { ...where, brand: ILike(`%${filters.text}%`) },
          { ...where, model: ILike(`%${filters.text}%`) },
        ],
        relations: { user: true },
      });
    }

    return await this.carRepository.find({ where, relations: { user: true } });
  }

  // Actualiza la información de un vehículo
  async update(id: number, updateCarDto: UpdateCarDto) {
    const car = await this.carRepository.findOneBy({ id: String(id) });
    if (!car) {
      throw new NotFoundException('Car not found');
    }

    const type = updateCarDto.type ?? car.type;
    const traction =
      updateCarDto.traction !== undefined
        ? updateCarDto.traction
        : car.traction;
    if (type === CarType.Moto && traction) {
      throw new BadRequestException('Traction only applies to cars');
    }

    return await this.carRepository.save({ ...car, ...updateCarDto });
  }

  // Marca un vehículo como principal. Solo puede haber uno principal por usuario,
  // por eso se desmarcan los demás en la misma transacción
  async setPrincipal(id: number) {
    const car = await this.carRepository.findOneBy({ id: String(id) });
    if (!car) {
      throw new NotFoundException('Car not found');
    }

    return await this.dataSource.transaction(async (manager) => {
      await manager.update(
        Car,
        { user_id: car.user_id },
        { is_principal: false },
      );

      car.is_principal = true;
      return await manager.save(car);
    });
  }

  // Elimina un vehículo. Sus fotos, build y guardados se eliminan en cascada.
  // Las preguntas y publicaciones pertenecen a otros módulos, por eso no se borran desde aquí
  async remove(id: number) {
    const questionsCount = await this.questionRepository.count({
      where: { car: { id: String(id) } },
    });
    const postsCount = await this.postRepository.count({
      where: { car: { id: String(id) } },
    });
    if (questionsCount > 0 || postsCount > 0) {
      throw new ConflictException(
        'Cannot delete: the car has questions or posts associated',
      );
    }

    const result = await this.carRepository.delete(id);
    if (result.affected) {
      return { id };
    }
    return null;
  }
}
