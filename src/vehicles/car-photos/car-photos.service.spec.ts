import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { CarPhotos } from '../../entities/carphotos.entity';
import { User } from '../../entities/user.entity';
import { CarService } from '../car/car.service';

import { CarPhotosService } from './car-photos.service';

// Pruebas unitarias de CarPhotosService. CarService se reemplaza por uno falso.
describe('CarPhotosService', () => {
  let service: CarPhotosService;

  const carPhotosRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    findOneBy: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };
  const carService = { findOne: jest.fn() };

  const owner = { id: '1' } as unknown as User;
  const moderator = {
    id: '9',
    role: { role_permissions: [{ permission: { code: 'moderate_content' } }] },
  } as unknown as User;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CarPhotosService,
        { provide: getRepositoryToken(CarPhotos), useValue: carPhotosRepository },
        { provide: CarService, useValue: carService },
      ],
    }).compile();
    service = module.get(CarPhotosService);
  });

  describe('create', () => {
    const dto = { carId: 5, photo_url: 'http://a.com/x.jpg' };

    it('propaga el 404 si el vehículo no existe', async () => {
      carService.findOne.mockRejectedValue(new NotFoundException());
      await expect(service.create(dto, owner)).rejects.toThrow(NotFoundException);
    });

    it('lanza 403 si el vehículo es de otro usuario', async () => {
      carService.findOne.mockResolvedValue({ id: '5', user_id: '7' });
      await expect(service.create(dto, owner)).rejects.toThrow(ForbiddenException);
      expect(carPhotosRepository.save).not.toHaveBeenCalled();
    });

    it('el dueño agrega una foto a su vehículo', async () => {
      const car = { id: '5', user_id: '1' };
      carService.findOne.mockResolvedValue(car);
      carPhotosRepository.create.mockReturnValue({});
      carPhotosRepository.save.mockResolvedValue({ id: '1' });

      await service.create(dto, owner);

      expect(carPhotosRepository.create).toHaveBeenCalledWith({ ...dto, car });
      expect(carPhotosRepository.save).toHaveBeenCalled();
    });
  });

  describe('findAll / findByCar', () => {
    it('findAll trae las fotos con su vehículo', async () => {
      carPhotosRepository.find.mockResolvedValue([]);
      await service.findAll();
      expect(carPhotosRepository.find).toHaveBeenCalledWith({ relations: { car: true } });
    });

    it('findByCar filtra por vehículo (id convertido a texto) y ordena por fecha', async () => {
      carPhotosRepository.find.mockResolvedValue([]);
      await service.findByCar(5);
      expect(carPhotosRepository.find).toHaveBeenCalledWith({
        where: { car: { id: '5' } },
        order: { created_at: 'ASC' },
      });
    });
  });

  describe('findOne', () => {
    it('devuelve la foto', async () => {
      carPhotosRepository.findOneBy.mockResolvedValue({ id: '1' });
      await expect(service.findOne(1)).resolves.toEqual({ id: '1' });
    });

    it('lanza 404 si no existe', async () => {
      carPhotosRepository.findOneBy.mockResolvedValue(null);
      await expect(service.findOne(1)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('lanza 404 si la foto no existe', async () => {
      carPhotosRepository.findOne.mockResolvedValue(null);
      await expect(service.update(1, { photo_url: 'http://a.com/y.jpg' }, owner)).rejects.toThrow(NotFoundException);
    });

    it('lanza 403 si la foto es de un vehículo ajeno', async () => {
      carPhotosRepository.findOne.mockResolvedValue({ id: '1', car: { user_id: '7' } });
      await expect(service.update(1, { photo_url: 'http://a.com/y.jpg' }, owner)).rejects.toThrow(ForbiddenException);
    });

    it('si el body llega vacío no llama a update (evita un error 500) y devuelve la foto', async () => {
      carPhotosRepository.findOne.mockResolvedValue({ id: '1', car: { user_id: '1' } });
      carPhotosRepository.findOneBy.mockResolvedValue({ id: '1' });

      await expect(service.update(1, {}, owner)).resolves.toEqual({ id: '1' });
      expect(carPhotosRepository.update).not.toHaveBeenCalled();
    });

    it('el dueño cambia la URL de la foto', async () => {
      carPhotosRepository.findOne.mockResolvedValue({ id: '1', car: { user_id: '1' } });
      carPhotosRepository.update.mockResolvedValue({});
      carPhotosRepository.findOneBy.mockResolvedValue({ id: '1', photo_url: 'http://a.com/y.jpg' });

      const result = await service.update(1, { photo_url: 'http://a.com/y.jpg' }, owner);

      expect(carPhotosRepository.update).toHaveBeenCalledWith(1, { photo_url: 'http://a.com/y.jpg' });
      expect(result).toEqual({ id: '1', photo_url: 'http://a.com/y.jpg' });
    });
  });

  describe('remove', () => {
    it('lanza 404 si la foto no existe', async () => {
      carPhotosRepository.findOne.mockResolvedValue(null);
      await expect(service.remove(1, owner)).rejects.toThrow(NotFoundException);
    });

    it('lanza 403 si no es el dueño ni moderador', async () => {
      carPhotosRepository.findOne.mockResolvedValue({ id: '1', car: { user_id: '7' } });
      await expect(service.remove(1, owner)).rejects.toThrow(ForbiddenException);
      expect(carPhotosRepository.delete).not.toHaveBeenCalled();
    });

    it('el dueño elimina su foto', async () => {
      carPhotosRepository.findOne.mockResolvedValue({ id: '1', car: { user_id: '1' } });
      carPhotosRepository.delete.mockResolvedValue({});
      await expect(service.remove(1, owner)).resolves.toEqual({ id: 1 });
    });

    it('un moderador puede eliminar la foto de otro usuario', async () => {
      carPhotosRepository.findOne.mockResolvedValue({ id: '1', car: { user_id: '7' } });
      carPhotosRepository.delete.mockResolvedValue({});
      await expect(service.remove(1, moderator)).resolves.toEqual({ id: 1 });
    });
  });
});
