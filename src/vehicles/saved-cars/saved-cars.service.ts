import {
  ConflictException,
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
  async create(createSavedCarDto: CreateSavedCarDto) {
    const user = await this.userRepository.findOneBy({
      id: createSavedCarDto.userId,
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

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

    return await this.savedCarsRepository.find({
      where,
      relations: { car: true },
      order: { created_at: 'DESC' },
    });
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

  async remove(id: number) {
    const result = await this.savedCarsRepository.delete(id);
    if (result.affected) {
      return { id };
    }
    return null;
  }
}
