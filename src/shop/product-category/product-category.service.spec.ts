import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { ProductCategory } from '../../entities/productcategory.entity';

import { ProductCategoryService } from './product-category.service';

// Pruebas unitarias de ProductCategoryService con un repositorio falso.
describe('ProductCategoryService', () => {
  let service: ProductCategoryService;

  const categoryRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    findOneBy: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [ProductCategoryService, { provide: getRepositoryToken(ProductCategory), useValue: categoryRepository }],
    }).compile();
    service = module.get(ProductCategoryService);
  });

  describe('create', () => {
    it('rechaza un nombre vacío', async () => {
      await expect(service.create({ name: '   ' })).rejects.toThrow('Name is required');
    });

    it('lanza 409 si ya existe una categoría con ese nombre', async () => {
      categoryRepository.findOneBy.mockResolvedValue({ id: '1', name: 'Motor' });
      await expect(service.create({ name: 'Motor' })).rejects.toThrow(ConflictException);
    });

    it('guarda el nombre sin espacios sobrantes', async () => {
      categoryRepository.findOneBy.mockResolvedValue(null);
      categoryRepository.create.mockReturnValue({ name: 'Motor' });
      categoryRepository.save.mockResolvedValue({ id: '1', name: 'Motor' });

      const result = await service.create({ name: '  Motor  ' });

      expect(categoryRepository.create).toHaveBeenCalledWith({ name: 'Motor' });
      expect(result).toEqual({ id: '1', name: 'Motor' });
    });
  });

  describe('findAll', () => {
    it('lista las categorías ordenadas alfabéticamente', async () => {
      categoryRepository.find.mockResolvedValue([]);
      await service.findAll();
      expect(categoryRepository.find).toHaveBeenCalledWith({ order: { name: 'ASC' } });
    });
  });

  describe('findOne', () => {
    it('devuelve la categoría', async () => {
      categoryRepository.findOneBy.mockResolvedValue({ id: '1' });
      await expect(service.findOne('1')).resolves.toEqual({ id: '1' });
    });

    it('lanza 404 si no existe', async () => {
      categoryRepository.findOneBy.mockResolvedValue(null);
      await expect(service.findOne('9')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('si no se envía nombre, guarda la categoría sin cambios', async () => {
      const category = { id: '1', name: 'Motor' };
      categoryRepository.findOneBy.mockResolvedValue(category);
      categoryRepository.save.mockResolvedValue(category);

      await service.update('1', {});

      expect(categoryRepository.save).toHaveBeenCalledWith({ id: '1', name: 'Motor' });
    });

    it('lanza 409 si el nuevo nombre ya está en uso', async () => {
      categoryRepository.findOneBy
        .mockResolvedValueOnce({ id: '1', name: 'Motor' }) // la categoría a editar
        .mockResolvedValueOnce({ id: '2', name: 'Llantas' }); // otra con el mismo nombre
      await expect(service.update('1', { name: 'Llantas' })).rejects.toThrow(ConflictException);
    });

    it('cambia el nombre (sin espacios sobrantes)', async () => {
      categoryRepository.findOneBy
        .mockResolvedValueOnce({ id: '1', name: 'Motor' })
        .mockResolvedValueOnce(null);
      categoryRepository.save.mockImplementation((c: unknown) => Promise.resolve(c));

      const result = await service.update('1', { name: ' Frenos ' });

      expect(result).toEqual({ id: '1', name: 'Frenos' });
    });
  });

  describe('remove', () => {
    it('lanza 404 si no existe', async () => {
      categoryRepository.findOne.mockResolvedValue(null);
      await expect(service.remove('9')).rejects.toThrow(NotFoundException);
    });

    it('lanza 400 si la categoría todavía tiene productos', async () => {
      categoryRepository.findOne.mockResolvedValue({ id: '1', products: [{ id: '3' }] });
      await expect(service.remove('1')).rejects.toThrow(BadRequestException);
      expect(categoryRepository.remove).not.toHaveBeenCalled();
    });

    it('elimina una categoría sin productos', async () => {
      const category = { id: '1', products: [] };
      categoryRepository.findOne.mockResolvedValue(category);
      categoryRepository.remove.mockResolvedValue(category);

      await service.remove('1');

      expect(categoryRepository.remove).toHaveBeenCalledWith(category);
    });
  });
});

