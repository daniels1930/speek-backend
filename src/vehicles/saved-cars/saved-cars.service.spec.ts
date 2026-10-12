import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { SavedCars, SavedCarsContext } from '../../entities/savedcars.entity';
import { User } from '../../entities/user.entity';
import { CarService } from '../car/car.service';

import { SavedCarsService } from './saved-cars.service';

// Pruebas unitarias de SavedCarsService. CarService se reemplaza por uno falso.
describe('SavedCarsService', () => {
  let service: SavedCarsService;

  const savedCarsRepository = {
    findOne: jest.fn(),
    findOneBy: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    delete: jest.fn(),
  };
  const userRepository = { findOneBy: jest.fn() };
  const carService = { findOne: jest.fn() };

  const user = { id: '1' } as unknown as User;
  const moderator = {
    id: '9',
    role: { role_permissions: [{ permission: { code: 'moderate_content' } }] },
  } as unknown as User;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SavedCarsService,
        { provide: getRepositoryToken(SavedCars), useValue: savedCarsRepository },
        { provide: getRepositoryToken(User), useValue: userRepository },
        { provide: CarService, useValue: carService },
      ],
    }).compile();
    service = module.get(SavedCarsService);
  });

  describe('create', () => {
    it('propaga el 404 si el vehículo no existe', async () => {
      carService.findOne.mockRejectedValue(new NotFoundException('Car with id 5 not found'));
      await expect(service.create({ carId: 5 }, user)).rejects.toThrow(NotFoundException);
    });

    it('lanza 409 si el vehículo ya está guardado en esa lista', async () => {
      carService.findOne.mockResolvedValue({ id: '5' });
      savedCarsRepository.findOne.mockResolvedValue({ id: '1' });
      await expect(service.create({ carId: 5 }, user)).rejects.toThrow(ConflictException);
    });

    it('si no se indica lista, guarda en favoritos', async () => {
      carService.findOne.mockResolvedValue({ id: '5' });
      savedCarsRepository.findOne.mockResolvedValue(null);
      savedCarsRepository.create.mockReturnValue({});
      savedCarsRepository.save.mockResolvedValue({ id: '1' });

      await service.create({ carId: 5 }, user);

      expect(savedCarsRepository.create).toHaveBeenCalledWith({
        user,
        car: { id: '5' },
        context: SavedCarsContext.Favorite,
      });
    });

    it('guarda en la lista indicada', async () => {
      carService.findOne.mockResolvedValue({ id: '5' });
      savedCarsRepository.findOne.mockResolvedValue(null);
      savedCarsRepository.create.mockReturnValue({});
      savedCarsRepository.save.mockResolvedValue({ id: '1' });

      await service.create({ carId: 5, context: 'dream_garage' as SavedCarsContext }, user);

      expect(savedCarsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ context: 'dream_garage' }),
      );
    });
  });

  describe('findAll', () => {
    it('lista todo con usuario y vehículo', async () => {
      savedCarsRepository.find.mockResolvedValue([]);
      await service.findAll();
      expect(savedCarsRepository.find).toHaveBeenCalledWith({ relations: { user: true, car: true } });
    });
  });

  describe('findByUser', () => {
    it('sin lista filtra solo por usuario', async () => {
      savedCarsRepository.find.mockResolvedValue([]);
      await service.findByUser('1');
      expect(savedCarsRepository.find.mock.calls[0][0].where).toEqual({ user: { id: '1' } });
    });

    it('con lista filtra también por contexto', async () => {
      savedCarsRepository.find.mockResolvedValue([]);
      await service.findByUser('1', 'favorite' as SavedCarsContext);
      expect(savedCarsRepository.find.mock.calls[0][0].where).toEqual({
        user: { id: '1' },
        context: 'favorite',
      });
    });
  });

  describe('findByCar', () => {
    it('propaga el 404 si el vehículo no existe', async () => {
      carService.findOne.mockRejectedValue(new NotFoundException());
      await expect(service.findByCar(5)).rejects.toThrow(NotFoundException);
    });

    it('devuelve la cantidad y los usuarios', async () => {
      carService.findOne.mockResolvedValue({ id: '5' });
      savedCarsRepository.find.mockResolvedValue([{ id: '1' }, { id: '2' }]);
      const result = await service.findByCar(5, 'following' as SavedCarsContext);
      expect(result.count).toBe(2);
      expect(savedCarsRepository.find.mock.calls[0][0].where).toEqual({
        car: { id: '5' },
        context: 'following',
      });
    });
  });

  describe('findOne', () => {
    it('devuelve el guardado', async () => {
      savedCarsRepository.findOne.mockResolvedValue({ id: '1' });
      await expect(service.findOne(1)).resolves.toEqual({ id: '1' });
    });

    it('lanza 404 si no existe', async () => {
      savedCarsRepository.findOne.mockResolvedValue(null);
      await expect(service.findOne(1)).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('lanza 404 si no existe', async () => {
      savedCarsRepository.findOneBy.mockResolvedValue(null);
      await expect(service.remove(1, user)).rejects.toThrow(NotFoundException);
    });

    it('lanza 403 si el guardado es de otro usuario y no es moderador', async () => {
      savedCarsRepository.findOneBy.mockResolvedValue({ id: '1', user_id: '7' });
      await expect(service.remove(1, user)).rejects.toThrow(ForbiddenException);
      expect(savedCarsRepository.delete).not.toHaveBeenCalled();
    });

    it('el dueño elimina su guardado', async () => {
      savedCarsRepository.findOneBy.mockResolvedValue({ id: '1', user_id: '1' });
      savedCarsRepository.delete.mockResolvedValue({});
      await expect(service.remove(1, user)).resolves.toEqual({ id: 1 });
    });

    it('un moderador puede eliminar el guardado de otro usuario', async () => {
      savedCarsRepository.findOneBy.mockResolvedValue({ id: '1', user_id: '7' });
      savedCarsRepository.delete.mockResolvedValue({});
      await expect(service.remove(1, moderator)).resolves.toEqual({ id: 1 });
    });
  });
});
