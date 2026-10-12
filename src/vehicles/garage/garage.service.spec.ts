import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { Car } from '../../entities/car.entity';
import { Garage } from '../../entities/garage.entity';
import { User } from '../../entities/user.entity';

import { GarageService } from './garage.service';

// Pruebas unitarias de GarageService con repositorios falsos.
describe('GarageService', () => {
  let service: GarageService;

  const garageRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    delete: jest.fn(),
  };
  const userRepository = { findOneBy: jest.fn() };
  const carRepository = { count: jest.fn() };

  const owner = { id: '1' } as unknown as User;
  // un moderador es quien tiene el permiso 'moderate_content'
  const moderator = {
    id: '9',
    role: { role_permissions: [{ permission: { code: 'moderate_content' } }] },
  } as unknown as User;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GarageService,
        { provide: getRepositoryToken(Garage), useValue: garageRepository },
        { provide: getRepositoryToken(User), useValue: userRepository },
        { provide: getRepositoryToken(Car), useValue: carRepository },
      ],
    }).compile();
    service = module.get(GarageService);
  });

  describe('create', () => {
    it('lanza 404 si el usuario no existe', async () => {
      userRepository.findOneBy.mockResolvedValue(null);
      await expect(service.create('1')).rejects.toThrow('User not found');
    });

    it('lanza 409 si el usuario ya tiene garage', async () => {
      userRepository.findOneBy.mockResolvedValue({ id: '1' });
      garageRepository.findOne.mockResolvedValue({ id: '3' });
      await expect(service.create('1')).rejects.toThrow(ConflictException);
    });

    it('crea el garage del usuario', async () => {
      const user = { id: '1' };
      userRepository.findOneBy.mockResolvedValue(user);
      garageRepository.findOne.mockResolvedValue(null);
      garageRepository.create.mockReturnValue({ user });
      garageRepository.save.mockResolvedValue({ id: '3', user });

      const result = await service.create('1');

      expect(garageRepository.create).toHaveBeenCalledWith({ user });
      expect(result).toEqual({ id: '3', user });
    });
  });

  describe('findAll', () => {
    it('lista los garages con su dueño', async () => {
      garageRepository.find.mockResolvedValue([]);
      await service.findAll();
      expect(garageRepository.find).toHaveBeenCalledWith({ relations: { user: true } });
    });
  });

  describe('findOne', () => {
    it('busca por id convertido a texto (los ids son bigint)', async () => {
      garageRepository.findOne.mockResolvedValue({ id: '3' });
      await service.findOne(3);
      expect(garageRepository.findOne).toHaveBeenCalledWith(expect.objectContaining({ where: { id: '3' } }));
    });

    it('lanza 404 si no existe', async () => {
      garageRepository.findOne.mockResolvedValue(null);
      await expect(service.findOne(3)).rejects.toThrow(NotFoundException);
    });
  });

  describe('findByUser', () => {
    it('devuelve el garage del usuario con sus vehículos', async () => {
      garageRepository.findOne.mockResolvedValue({ id: '3', cars: [] });
      await expect(service.findByUser('1')).resolves.toEqual({ id: '3', cars: [] });
    });

    it('devuelve null si el usuario aún no tiene garage', async () => {
      garageRepository.findOne.mockResolvedValue(null);
      await expect(service.findByUser('1')).resolves.toBeNull();
    });
  });

  describe('remove', () => {
    it('lanza 404 si el garage no existe', async () => {
      garageRepository.findOne.mockResolvedValue(null);
      await expect(service.remove(3, owner)).rejects.toThrow(NotFoundException);
    });

    it('lanza 403 si no es el dueño ni moderador', async () => {
      garageRepository.findOne.mockResolvedValue({ id: '3', user: { id: '5' } });
      await expect(service.remove(3, owner)).rejects.toThrow(ForbiddenException);
    });

    it('lanza 409 si el garage todavía tiene vehículos', async () => {
      garageRepository.findOne.mockResolvedValue({ id: '3', user: { id: '1' } });
      carRepository.count.mockResolvedValue(2);
      await expect(service.remove(3, owner)).rejects.toThrow('Cannot delete: the garage still has vehicles');
      expect(garageRepository.delete).not.toHaveBeenCalled();
    });

    it('lanza 404 si el delete no afectó ninguna fila', async () => {
      garageRepository.findOne.mockResolvedValue({ id: '3', user: { id: '1' } });
      carRepository.count.mockResolvedValue(0);
      garageRepository.delete.mockResolvedValue({ affected: 0 });
      await expect(service.remove(3, owner)).rejects.toThrow(NotFoundException);
    });

    it('el dueño elimina su garage vacío', async () => {
      garageRepository.findOne.mockResolvedValue({ id: '3', user: { id: '1' } });
      carRepository.count.mockResolvedValue(0);
      garageRepository.delete.mockResolvedValue({ affected: 1 });
      await expect(service.remove(3, owner)).resolves.toEqual({ id: 3 });
    });

    it('un moderador también puede eliminar un garage vacío', async () => {
      garageRepository.findOne.mockResolvedValue({ id: '3', user: { id: '1' } });
      carRepository.count.mockResolvedValue(0);
      garageRepository.delete.mockResolvedValue({ affected: 1 });
      await expect(service.remove(3, moderator)).resolves.toEqual({ id: 3 });
    });
  });
});
