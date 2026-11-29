import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { SavedCars, SavedCarsContext } from '../../entities/savedcars.entity';
import { User } from '../../entities/user.entity';
import { CarService } from '../car/car.service';

import { CreateSavedCarDto } from './dto/create-saved-car.dto';

@Injectable()
export class SavedCarsService {
  constructor(
    @InjectRepository(SavedCars)
    private readonly savedCarsRepository: Repository<SavedCars>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private carService: CarService,
  ) {}

  // Guarda un vehículo en favoritos o en el Dream Garage de un usuario
  // La lista es del usuario del token (req.user)
  async create(createSavedCarDto: CreateSavedCarDto, currentUser: User) {
    const user = currentUser;

    // findOne lanza NotFoundException si el vehículo no existe
    const car = await this.carService.findOne(createSavedCarDto.carId);

    const context = createSavedCarDto.context ?? SavedCarsContext.Favorite;

    // Un mismo vehículo no se puede guardar dos veces en la misma lista
    const alreadyExists = await this.savedCarsRepository.findOne({
      where: {
        user: { id: user.id },
        car: { id: car.id },
        context,
      },
    });
    if (alreadyExists) {
      throw new ConflictException('This car is already saved in that list');
    }

    const newSavedCar = this.savedCarsRepository.create({ user, car, context });
    return await this.savedCarsRepository.save(newSavedCar);
  }

  findAll() {
    return this.savedCarsRepository.find({
      relations: {
        user: true,
        car: true,
      },
    });
  }

  // Vehículos guardados por un usuario, opcionalmente filtrados por lista (favorite / dream_garage)
  async findByUser(userId: string, context?: SavedCarsContext) {
    const where: any = { user: { id: userId } };

    if (context) {
      where.context = context;
    }

    const savedCars = await this.savedCarsRepository.find({
      where,
      relations: { car: { user: true, modifications: true, saved_cars: true } },
      order: { created_at: 'DESC' },
    });

    // Para las tarjetas del Dream Garage: el dueño de cada vehículo, cuántas mejoras
    // tiene y en cuántos Dream Garage está (sin mandar las listas completas)
    return savedCars.map((savedCar) => {
      const { modifications, saved_cars, user, ...car } = savedCar.car;
      return {
        ...savedCar,
        car: {
          ...car,
          user: {
            id: user.id,
            name: user.name,
            username: user.username,
            picture: user.picture,
          },
          mods_count: modifications.length,
          installed_count: modifications.filter(
            (modification) => modification.status === 'installed',
          ).length,
          dream_count: saved_cars.filter(
            (saved) => saved.context === SavedCarsContext.DreamGarage,
          ).length,
        },
      };
    });
  }

  // quiénes siguen (o guardaron) un vehículo. ej: context=following -> seguidores del vehículo
  async findByCar(carId: number, context?: SavedCarsContext) {
    // findOne lanza NotFoundException si el vehículo no existe
    await this.carService.findOne(carId);

    const where: any = { car: { id: String(carId) } };
    if (context) {
      where.context = context;
    }

    const savedCars = await this.savedCarsRepository.find({
      where,
      relations: { user: true },
      order: { created_at: 'DESC' },
    });
    return { count: savedCars.length, users: savedCars };
  }

  async findOne(id: number) {
    const savedCar = await this.savedCarsRepository.findOne({
      where: { id: String(id) },
      relations: { user: true, car: true },
    });
    if (!savedCar) {
      throw new NotFoundException(`SavedCar with id ${id} not found`);
    }
    return savedCar;
  }

  async remove(id: number, currentUser: User) {
    const savedCar = await this.savedCarsRepository.findOneBy({
      id: String(id),
    });
    if (!savedCar) {
      throw new NotFoundException(`SavedCar with id ${id} not found`);
    }
    if (
      savedCar.user_id !== currentUser.id &&
      !currentUser.role?.role_permissions?.some(
        (rolePermission) => rolePermission.permission.code === 'moderate_content',
      )
    ) {
      throw new ForbiddenException('Only the owner can perform this action');
    }

    await this.savedCarsRepository.delete(id);
    return { id };
  }
}
