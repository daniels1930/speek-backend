import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { Answers } from '../../entities/answers.entity';
import { Car, CarType } from '../../entities/car.entity';
import { Post } from '../../entities/post.entity';
import { Question } from '../../entities/question.entity';
import { User } from '../../entities/user.entity';
import { GarageService } from '../garage/garage.service';

import { CarService } from './car.service';
import { CreateCarDto } from './dto/create-car.dto';

// Pruebas unitarias de CarService. Repositorios, GarageService y DataSource son falsos.
describe('CarService', () => {
  let service: CarService;

  // QueryBuilder falso: cada método devuelve el mismo objeto (encadenable) y getRawMany entrega los datos
  const queryBuilder: Record<string, jest.Mock> = {};
  ['select', 'addSelect', 'leftJoin', 'where', 'groupBy', 'orderBy', 'addOrderBy', 'limit'].forEach((method) => {
    queryBuilder[method] = jest.fn().mockReturnValue(queryBuilder);
  });
  queryBuilder.getRawMany = jest.fn();

  const carRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    findOneBy: jest.fn(),
    query: jest.fn(),
    createQueryBuilder: jest.fn(() => queryBuilder),
  };
  const userRepository = { find: jest.fn() };
  const questionRepository = {};
  const postRepository = {};
  const garageService = { findByUser: jest.fn(), create: jest.fn() };

  const manager = { find: jest.fn(), delete: jest.fn(), update: jest.fn(), save: jest.fn() };
  const dataSource = {
    transaction: jest.fn((callback: (m: typeof manager) => unknown) => callback(manager)),
  };

  const owner = { id: '1' } as unknown as User;
  const moderator = {
    id: '9',
    role: { role_permissions: [{ permission: { code: 'moderate_content' } }] },
  } as unknown as User;

  const carDto = { name: 'Mi carro', type: CarType.Carro, brand: 'Mazda', model: '3' } as CreateCarDto;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CarService,
        { provide: getRepositoryToken(Car), useValue: carRepository },
        { provide: getRepositoryToken(User), useValue: userRepository },
        { provide: getRepositoryToken(Question), useValue: questionRepository },
        { provide: getRepositoryToken(Post), useValue: postRepository },
        { provide: GarageService, useValue: garageService },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();
    service = module.get(CarService);
  });

  describe('create', () => {
    it('rechaza la tracción en una moto', async () => {
      const dto = { ...carDto, type: CarType.Moto, traction: 'awd' } as CreateCarDto;
      await expect(service.create(dto, owner)).rejects.toThrow('Traction only applies to cars');
    });

    it('usa el garage existente del usuario', async () => {
      const garage = { id: '3' };
      garageService.findByUser.mockResolvedValue(garage);
      carRepository.create.mockReturnValue({});
      carRepository.save.mockResolvedValue({ id: '10' });

      await service.create(carDto, owner);

      expect(garageService.create).not.toHaveBeenCalled();
      expect(carRepository.create).toHaveBeenCalledWith({ ...carDto, user: owner, garage });
    });

    it('crea el garage si el usuario todavía no tiene uno', async () => {
      const garage = { id: '4' };
      garageService.findByUser.mockResolvedValue(null);
      garageService.create.mockResolvedValue(garage);
      carRepository.create.mockReturnValue({});
      carRepository.save.mockResolvedValue({ id: '10' });

      await service.create(carDto, owner);

      expect(garageService.create).toHaveBeenCalledWith('1');
      expect(carRepository.create).toHaveBeenCalledWith(expect.objectContaining({ garage }));
    });
  });

  describe('findAll / findOne / findByUser', () => {
    it('findAll trae los vehículos con su dueño', async () => {
      carRepository.find.mockResolvedValue([]);
      await service.findAll();
      expect(carRepository.find).toHaveBeenCalledWith({ relations: { user: true } });
    });

    it('findOne busca con el id convertido a texto', async () => {
      carRepository.findOne.mockResolvedValue({ id: '5' });
      await service.findOne(5);
      expect(carRepository.findOne.mock.calls[0][0].where).toEqual({ id: '5' });
    });

    it('findOne lanza 404 si no existe', async () => {
      carRepository.findOne.mockResolvedValue(null);
      await expect(service.findOne(5)).rejects.toThrow('Car with id 5 not found');
    });

    it('findByUser pone el vehículo principal primero', async () => {
      carRepository.find.mockResolvedValue([]);
      await service.findByUser('1');
      expect(carRepository.find).toHaveBeenCalledWith({
        where: { user: { id: '1' } },
        order: { is_principal: 'DESC', created_at: 'ASC' },
      });
    });
  });

  describe('getShareLink', () => {
    const original = process.env.PUBLIC_APP_URL;
    afterEach(() => {
      // se restaura la variable de entorno para no afectar otras pruebas
      if (original === undefined) {
        delete process.env.PUBLIC_APP_URL;
      } else {
        process.env.PUBLIC_APP_URL = original;
      }
    });

    it('usa PUBLIC_APP_URL quitando la barra final', async () => {
      process.env.PUBLIC_APP_URL = 'https://mi-app.com/';
      carRepository.findOne.mockResolvedValue({ id: '5' });
      await expect(service.getShareLink(5)).resolves.toEqual({ share_url: 'https://mi-app.com/vehicles/5' });
    });

    it('sin variable de entorno usa localhost:3000', async () => {
      delete process.env.PUBLIC_APP_URL;
      carRepository.findOne.mockResolvedValue({ id: '5' });
      await expect(service.getShareLink(5)).resolves.toEqual({ share_url: 'http://localhost:3000/vehicles/5' });
    });

    it('lanza 404 si el vehículo no existe', async () => {
      carRepository.findOne.mockResolvedValue(null);
      await expect(service.getShareLink(5)).rejects.toThrow(NotFoundException);
    });
  });

  describe('findWithFilters', () => {
    it('sin filtros busca con where vacío', async () => {
      carRepository.find.mockResolvedValue([]);
      await service.findWithFilters({});
      expect(carRepository.find).toHaveBeenCalledWith({ where: {}, relations: { user: true } });
    });

    it('filtra por tipo y marca', async () => {
      carRepository.find.mockResolvedValue([]);
      await service.findWithFilters({ type: CarType.Moto, brand: 'yam' });
      const where = carRepository.find.mock.calls[0][0].where;
      expect(where.type).toBe(CarType.Moto);
      expect(where.brand).toBeDefined(); // ILike('%yam%')
    });

    it('el texto libre busca en marca O modelo (arreglo de condiciones)', async () => {
      carRepository.find.mockResolvedValue([]);
      await service.findWithFilters({ type: CarType.Carro, text: 'maz' });
      const where = carRepository.find.mock.calls[0][0].where;
      expect(where).toHaveLength(2);
      expect(where[0].type).toBe(CarType.Carro);
      expect(where[0].brand).toBeDefined();
      expect(where[1].model).toBeDefined();
    });
  });

  describe('update', () => {
    it('lanza 404 si el vehículo no existe', async () => {
      carRepository.findOneBy.mockResolvedValue(null);
      await expect(service.update(5, { name: 'X' }, owner)).rejects.toThrow('Car not found');
    });

    it('lanza 403 si no es el dueño', async () => {
      carRepository.findOneBy.mockResolvedValue({ id: '5', user_id: '7', type: CarType.Carro });
      await expect(service.update(5, { name: 'X' }, owner)).rejects.toThrow(ForbiddenException);
    });

    it('rechaza dejar una moto con tracción', async () => {
      carRepository.findOneBy.mockResolvedValue({ id: '5', user_id: '1', type: CarType.Moto, traction: null });
      await expect(service.update(5, { traction: 'awd' }, owner)).rejects.toThrow(BadRequestException);
    });

    it('rechaza cambiar a moto un vehículo que ya tiene tracción', async () => {
      carRepository.findOneBy.mockResolvedValue({ id: '5', user_id: '1', type: CarType.Carro, traction: 'awd' });
      await expect(service.update(5, { type: CarType.Moto }, owner)).rejects.toThrow(BadRequestException);
    });

    it('el dueño actualiza su vehículo', async () => {
      const car = { id: '5', user_id: '1', type: CarType.Carro, name: 'Viejo' };
      carRepository.findOneBy.mockResolvedValue(car);
      carRepository.save.mockImplementation((c: unknown) => Promise.resolve(c));

      const result = await service.update(5, { name: 'Nuevo' }, owner);

      expect(result).toEqual({ ...car, name: 'Nuevo' });
    });
  });

  describe('setPrincipal', () => {
    it('lanza 404 si el vehículo no existe', async () => {
      carRepository.findOneBy.mockResolvedValue(null);
      await expect(service.setPrincipal(5, owner)).rejects.toThrow(NotFoundException);
    });

    it('lanza 403 si no es el dueño', async () => {
      carRepository.findOneBy.mockResolvedValue({ id: '5', user_id: '7' });
      await expect(service.setPrincipal(5, owner)).rejects.toThrow(ForbiddenException);
    });

    it('desmarca los demás vehículos del usuario y marca este como principal', async () => {
      const car = { id: '5', user_id: '1', is_principal: false };
      carRepository.findOneBy.mockResolvedValue(car);
      manager.save.mockImplementation((c: unknown) => Promise.resolve(c));

      const result = await service.setPrincipal(5, owner);

      expect(manager.update).toHaveBeenCalledWith(Car, { user_id: '1' }, { is_principal: false });
      expect(result).toEqual({ id: '5', user_id: '1', is_principal: true });
    });
  });

  describe('remove', () => {
    it('lanza 404 si el vehículo no existe', async () => {
      carRepository.findOneBy.mockResolvedValue(null);
      await expect(service.remove(5, owner)).rejects.toThrow(NotFoundException);
    });

    it('lanza 403 si no es el dueño ni moderador', async () => {
      carRepository.findOneBy.mockResolvedValue({ id: '5', user_id: '7' });
      await expect(service.remove(5, owner)).rejects.toThrow(ForbiddenException);
      expect(dataSource.transaction).not.toHaveBeenCalled();
    });

    it('borra preguntas con sus respuestas, desasocia los posts y elimina el vehículo', async () => {
      carRepository.findOneBy.mockResolvedValue({ id: '5', user_id: '1' });
      manager.find.mockResolvedValue([{ id: '100' }, { id: '101' }]);

      const result = await service.remove(5, owner);

      expect(manager.delete).toHaveBeenCalledWith(Answers, expect.objectContaining({ question_id: expect.anything() }));
      expect(manager.delete).toHaveBeenCalledWith(Question, expect.objectContaining({ id: expect.anything() }));
      expect(manager.update).toHaveBeenCalledWith(Post, { car_id: '5' }, { car_id: null });
      expect(manager.delete).toHaveBeenCalledWith(Car, { id: '5' });
      expect(result).toEqual({ id: 5 });
    });

    it('si el vehículo no tiene preguntas, no borra respuestas ni preguntas', async () => {
      carRepository.findOneBy.mockResolvedValue({ id: '5', user_id: '1' });
      manager.find.mockResolvedValue([]);

      await service.remove(5, owner);

      expect(manager.delete).not.toHaveBeenCalledWith(Answers, expect.anything());
      expect(manager.delete).toHaveBeenCalledWith(Car, { id: '5' });
    });

    it('un moderador puede eliminar el vehículo de otro usuario', async () => {
      carRepository.findOneBy.mockResolvedValue({ id: '5', user_id: '7' });
      manager.find.mockResolvedValue([]);
      await expect(service.remove(5, moderator)).resolves.toEqual({ id: 5 });
    });
  });

  describe('findFeatured', () => {
    it('con tipo devuelve los vehículos destacados con su número de guardados', async () => {
      queryBuilder.getRawMany.mockResolvedValue([{ id: '1', saves: '3' }]);
      carRepository.find.mockResolvedValue([{ id: '1', brand: 'Mazda' }]);

      const result = await service.findFeatured(CarType.Carro, 6);

      expect(result).toEqual([{ id: '1', brand: 'Mazda', saves_count: 3 }]);
    });

    it('sin tipo devuelve carros y motos por separado', async () => {
      queryBuilder.getRawMany.mockResolvedValue([]);
      await expect(service.findFeatured()).resolves.toEqual({ carros: [], motos: [] });
      expect(queryBuilder.getRawMany).toHaveBeenCalledTimes(2);
    });

    it('si no hay ranking no consulta los vehículos', async () => {
      queryBuilder.getRawMany.mockResolvedValue([]);
      await service.findFeatured(CarType.Moto);
      expect(carRepository.find).not.toHaveBeenCalled();
    });
  });

  describe('findPopularBuilds', () => {
    it('devuelve una lista vacía si ningún vehículo tiene modificaciones', async () => {
      carRepository.query.mockResolvedValue([]);
      await expect(service.findPopularBuilds()).resolves.toEqual([]);
      expect(carRepository.find).not.toHaveBeenCalled();
    });

    it('agrega los conteos de likes y comentarios como números', async () => {
      carRepository.query.mockResolvedValue([{ id: '1', likes: '2', comments: '3' }]);
      carRepository.find.mockResolvedValue([{ id: '1', brand: 'Mazda' }]);

      const result = await service.findPopularBuilds(5);

      expect(carRepository.query).toHaveBeenCalledWith(expect.any(String), [5]);
      expect(result).toEqual([{ id: '1', brand: 'Mazda', likes_count: 2, comments_count: 3 }]);
    });
  });

  describe('search', () => {
    it('rechaza un texto vacío', async () => {
      await expect(service.search('   ')).rejects.toThrow('The search text is required');
    });

    it('devuelve vehículos, usuarios y marcas con su conteo numérico', async () => {
      carRepository.find.mockResolvedValue([{ id: '1' }]);
      userRepository.find.mockResolvedValue([{ id: '2' }]);
      queryBuilder.getRawMany.mockResolvedValue([{ brand: 'Mazda', vehicles: '4' }]);

      const result = await service.search(' maz ');

      expect(result).toEqual({
        vehicles: [{ id: '1' }],
        users: [{ id: '2' }],
        brands: [{ brand: 'Mazda', vehicles: 4 }],
      });
    });
  });
});
