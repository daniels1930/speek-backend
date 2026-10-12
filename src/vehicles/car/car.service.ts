import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, ILike, In, Repository } from 'typeorm';

import { Answers } from '../../entities/answers.entity';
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
  // El dueño es el usuario del token (req.user)
  async create(createCarDto: CreateCarDto, currentUser: User) {
    const user = currentUser;

    // La tracción solo aplica para carros
    if (createCarDto.type === CarType.Moto && createCarDto.traction) {
      throw new BadRequestException('Traction only applies to cars');
    }

    // Si el usuario todavía no tiene garage, se le crea al registrar su primer vehículo
    const garage =
      (await this.garageService.findByUser(user.id)) ??
      (await this.garageService.create(user.id));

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

  // el cliente puede usar este enlace para compartir el perfil público.
  async getShareLink(id: number) {
    await this.findOne(id);
    const appUrl = (process.env.PUBLIC_APP_URL ?? 'http://localhost:3000').replace(/\/$/, '');
    return { share_url: `${appUrl}/vehicles/${id}` };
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
  async update(id: number, updateCarDto: UpdateCarDto, currentUser: User) {
    const car = await this.carRepository.findOneBy({ id: String(id) });
    if (!car) {
      throw new NotFoundException('Car not found');
    }
    // solo el dueño edita su vehículo
    if (car.user_id !== currentUser.id) {
      throw new ForbiddenException('Only the owner can perform this action');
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
  async setPrincipal(id: number, currentUser: User) {
    const car = await this.carRepository.findOneBy({ id: String(id) });
    if (!car) {
      throw new NotFoundException('Car not found');
    }
    if (car.user_id !== currentUser.id) {
      throw new ForbiddenException('Only the owner can perform this action');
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

  // elimina un vehículo con su información asociada.
  // Fotos, build y guardados se borran en cascada (onDelete en las entities);
  // sus preguntas (con respuestas) se borran aquí; los posts son del usuario, así que solo
  // dejan de estar asociados al vehículo. Todo en una transacción
  async remove(id: number, currentUser: User) {
    const car = await this.carRepository.findOneBy({ id: String(id) });
    if (!car) {
      throw new NotFoundException(`Car with id ${id} not found`);
    }
    // el dueño o un moderador (admin) puede borrarlo
    if (
      car.user_id !== currentUser.id &&
      !currentUser.role?.role_permissions?.some(
        (rolePermission) => rolePermission.permission.code === 'moderate_content',
      )
    ) {
      throw new ForbiddenException('Only the owner can perform this action');
    }

    await this.dataSource.transaction(async (manager) => {
      const questions = await manager.find(Question, {
        where: { car_id: car.id },
        select: { id: true },
      });
      const questionIds = questions.map((question) => question.id);
      if (questionIds.length > 0) {
        await manager.delete(Answers, { question_id: In(questionIds) });
        await manager.delete(Question, { id: In(questionIds) });
      }

      await manager.update(Post, { car_id: car.id }, { car_id: null });
      await manager.delete(Car, { id: car.id });
    });
    return { id };
  }

  // Carga los vehículos de una lista de ids respetando el orden del ranking
  private async carsInOrder(ids: string[]) {
    if (ids.length === 0) {
      return [];
    }
    const cars = await this.carRepository.find({
      where: { id: In(ids) },
      relations: { user: true },
    });
    return ids
      .map((id) => cars.find((car) => car.id === id))
      .filter((car): car is Car => car !== undefined);
  }

  // vehículos destacados = los más guardados por la comunidad
  // (favoritos + Dream Garage + seguidores). Sin tipo, devuelve carros y motos por separado
  async findFeatured(type?: CarType, limit = 6) {
    if (type) {
      return this.featuredByType(type, limit);
    }
    return {
      carros: await this.featuredByType(CarType.Carro, limit),
      motos: await this.featuredByType(CarType.Moto, limit),
    };
  }

  private async featuredByType(type: CarType, limit: number) {
    const ranking: { id: string; saves: string }[] = await this.carRepository
      .createQueryBuilder('car')
      .select('car.id', 'id')
      .addSelect('COUNT(saved.id)', 'saves')
      .leftJoin('car.saved_cars', 'saved')
      .where('car.type = :type', { type })
      .groupBy('car.id')
      .orderBy('saves', 'DESC')
      .addOrderBy('car.created_at', 'DESC')
      .limit(limit)
      .getRawMany();

    const cars = await this.carsInOrder(ranking.map((row) => String(row.id)));
    return cars.map((car, i) => ({
      ...car,
      saves_count: Number(ranking[i].saves),
    }));
  }

  // builds populares = vehículos con modificaciones, ordenados por la interacción
  // (likes + comentarios) que tienen las publicaciones asociadas a ese vehículo
  async findPopularBuilds(limit = 6) {
    // subconsulta: Postgres no deja usar los alias (likes, comments) dentro de una suma en el ORDER BY
    const ranking: { id: string; likes: string; comments: string }[] =
      await this.carRepository.query(
        `SELECT * FROM (
          SELECT c.id, c.created_at,
            (SELECT COUNT(*) FROM "Likes" l JOIN "Post" p ON p.id = l.post_id WHERE p.car_id = c.id) AS likes,
            (SELECT COUNT(*) FROM "Comments" cm JOIN "Post" p ON p.id = cm.post_id WHERE p.car_id = c.id) AS comments
          FROM "Car" c
          WHERE EXISTS (SELECT 1 FROM "Modifications" m WHERE m.car_id = c.id)
        ) ranking
        ORDER BY ranking.likes + ranking.comments DESC, ranking.created_at DESC
        LIMIT $1`,
        [limit],
      );

    const ids = ranking.map((row) => String(row.id));
    if (ids.length === 0) {
      return [];
    }
    const cars = await this.carRepository.find({
      where: { id: In(ids) },
      relations: { user: true, modifications: { modification_catalog: true } },
    });
    return ranking.map((row) => {
      const car = cars.find((c) => c.id === String(row.id))!;
      return {
        ...car,
        likes_count: Number(row.likes),
        comments_count: Number(row.comments),
      };
    });
  }

  // un solo buscador para Discover -> vehículos, usuarios y marcas
  async search(text: string) {
    const term = text?.trim();
    if (!term) {
      throw new BadRequestException('The search text is required');
    }
    const like = ILike(`%${term}%`);

    const vehicles = await this.carRepository.find({
      where: [{ name: like }, { brand: like }, { model: like }],
      relations: { user: true },
      take: 20,
    });

    const users = await this.userRepository.find({
      where: [{ username: like }, { name: like }],
      select: { id: true, username: true, name: true, picture: true },
      take: 20,
    });

    // marcas distintas que coinciden, con cuántos vehículos tiene cada una
    const brands: { brand: string; vehicles: string }[] =
      await this.carRepository
        .createQueryBuilder('car')
        .select('car.brand', 'brand')
        .addSelect('COUNT(*)', 'vehicles')
        .where('car.brand ILIKE :term', { term: `%${term}%` })
        .groupBy('car.brand')
        .orderBy('vehicles', 'DESC')
        .getRawMany();

    return {
      vehicles,
      users,
      brands: brands.map((row) => ({
        brand: row.brand,
        vehicles: Number(row.vehicles),
      })),
    };
  }
}
