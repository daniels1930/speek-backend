import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, QueryFailedError } from 'typeorm';

import { Product, ProductVehicleType } from '../../entities/product.entity';
import { ProductCategory } from '../../entities/productcategory.entity';
import { ProductPhotos } from '../../entities/productphotos.entity';

import { CreateProductDto } from './dto/create-product.dto';
import { ProductService } from './product.service';

// Pruebas unitarias de ProductService.
// No se usa la base de datos real: los repositorios y el DataSource se reemplazan por
// funciones falsas (jest.fn) para controlar qué devuelven y comprobar cómo se llaman.
describe('ProductService', () => {
  let service: ProductService;

  // Repositorio falso de Product: solo los métodos que usa el servicio
  const productRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    preload: jest.fn(),
    query: jest.fn(),
  };
  const categoryRepository = { findOneBy: jest.fn() };

  // "manager" es lo que recibe el callback de una transacción
  const manager = { delete: jest.fn(), remove: jest.fn() };
  const dataSource = {
    // ejecuta el callback con el manager falso, igual que haría TypeORM
    transaction: jest.fn((callback: (m: typeof manager) => unknown) => callback(manager)),
  };

  const product = { id: '1', name: 'Turbo', price: '100', photos: [], category: null };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductService,
        { provide: getRepositoryToken(Product), useValue: productRepository },
        { provide: getRepositoryToken(ProductCategory), useValue: categoryRepository },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();
    service = module.get(ProductService);
  });

  describe('create', () => {
    it('rechaza un nombre vacío', async () => {
      await expect(service.create({ name: '  ', price: '10' } as CreateProductDto)).rejects.toThrow(
        'Name is required',
      );
    });

    it('rechaza un precio negativo', async () => {
      await expect(service.create({ name: 'A', price: '-1' } as CreateProductDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('rechaza un precio que no es número', async () => {
      await expect(service.create({ name: 'A', price: 'abc' } as CreateProductDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it("rechaza un vehicle_type distinto de 'carro' o 'moto'", async () => {
      const dto = { name: 'A', price: '10', vehicle_type: 'avion' as ProductVehicleType };
      await expect(service.create(dto as CreateProductDto)).rejects.toThrow(
        "vehicle_type must be 'carro' or 'moto'",
      );
    });

    it('lanza 404 si la categoría no existe', async () => {
      categoryRepository.findOneBy.mockResolvedValue(null);
      await expect(
        service.create({ name: 'A', price: '10', category_id: '99' } as CreateProductDto),
      ).rejects.toThrow(NotFoundException);
      expect(productRepository.save).not.toHaveBeenCalled();
    });

    it('crea un producto sin categoría y no ejecuta el UPDATE de la categoría', async () => {
      productRepository.create.mockReturnValue({ name: 'A' });
      productRepository.save.mockResolvedValue({ id: '1' });
      productRepository.findOne.mockResolvedValue(product);

      const result = await service.create({ name: 'A', price: '10' } as CreateProductDto);

      expect(productRepository.save).toHaveBeenCalled();
      expect(productRepository.query).not.toHaveBeenCalled();
      expect(result).toBe(product);
    });

    it('crea un producto con categoría y la asigna con SQL directo', async () => {
      categoryRepository.findOneBy.mockResolvedValue({ id: '5' });
      productRepository.create.mockReturnValue({ name: 'A' });
      productRepository.save.mockResolvedValue({ id: '1' });
      productRepository.findOne.mockResolvedValue(product);

      await service.create({ name: 'A', price: '10', category_id: '5' } as CreateProductDto);

      // los parámetros son [categoryId, productId]
      expect(productRepository.query).toHaveBeenCalledWith(expect.stringContaining('UPDATE'), ['5', '1']);
    });
  });

  describe('findAll', () => {
    it('sin filtros ordena por created_at ascendente', async () => {
      productRepository.find.mockResolvedValue([product]);
      await service.findAll({});
      expect(productRepository.find).toHaveBeenCalledWith(
        expect.objectContaining({ where: {}, order: { created_at: 'ASC' } }),
      );
    });

    it('aplica búsqueda por nombre, categoría y tipo de vehículo', async () => {
      productRepository.find.mockResolvedValue([]);
      await service.findAll({ search: ' turbo ', category_id: '2', vehicle_type: 'carro' });
      const options = productRepository.find.mock.calls[0][0];
      expect(options.where.name).toBeDefined(); // ILike('%turbo%')
      expect(options.where.category_id).toBe('2');
      expect(options.where.vehicle_type).toBe('carro');
    });

    it('lanza 400 con un vehicle_type inválido (error síncrono)', () => {
      expect(() => service.findAll({ vehicle_type: 'avion' })).toThrow(BadRequestException);
    });

    it('usa solo los campos de orden permitidos y la dirección DESC', async () => {
      productRepository.find.mockResolvedValue([]);
      await service.findAll({ sort_by: 'price', order: 'desc' });
      expect(productRepository.find.mock.calls[0][0].order).toEqual({ price: 'DESC' });
    });

    it('ignora un campo de orden no permitido y usa created_at', async () => {
      productRepository.find.mockResolvedValue([]);
      await service.findAll({ sort_by: 'password' });
      expect(productRepository.find.mock.calls[0][0].order).toEqual({ created_at: 'ASC' });
    });
  });

  describe('findOne', () => {
    it('devuelve el producto con su categoría y fotos', async () => {
      productRepository.findOne.mockResolvedValue(product);
      await expect(service.findOne('1')).resolves.toBe(product);
      expect(productRepository.findOne).toHaveBeenCalledWith(
        expect.objectContaining({ relations: { category: true, photos: true } }),
      );
    });

    it('lanza 404 si no existe', async () => {
      productRepository.findOne.mockResolvedValue(null);
      await expect(service.findOne('99')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('lanza 404 si preload no encuentra el producto', async () => {
      productRepository.preload.mockResolvedValue(undefined);
      await expect(service.update('99', { name: 'Nuevo' })).rejects.toThrow(NotFoundException);
      expect(productRepository.save).not.toHaveBeenCalled();
    });

    it('rechaza un precio inválido antes de tocar la base de datos', async () => {
      await expect(service.update('1', { price: '-5' })).rejects.toThrow(BadRequestException);
      expect(productRepository.preload).not.toHaveBeenCalled();
    });

    it('actualiza y devuelve el producto recargado', async () => {
      productRepository.preload.mockResolvedValue({ id: '1', name: 'Nuevo' });
      productRepository.save.mockResolvedValue({});
      productRepository.findOne.mockResolvedValue({ ...product, name: 'Nuevo' });

      const result = await service.update('1', { name: 'Nuevo' });

      expect(productRepository.save).toHaveBeenCalled();
      expect(result.name).toBe('Nuevo');
    });
  });

  describe('remove', () => {
    it('lanza 404 si el producto no existe', async () => {
      productRepository.findOne.mockResolvedValue(null);
      await expect(service.remove('99')).rejects.toThrow(NotFoundException);
    });

    it('borra primero las fotos y luego el producto dentro de una transacción', async () => {
      productRepository.findOne.mockResolvedValue(product);
      manager.remove.mockResolvedValue(product);

      await service.remove('1');

      expect(manager.delete).toHaveBeenCalledWith(ProductPhotos, { product_id: '1' });
      expect(manager.remove).toHaveBeenCalledWith(product);
    });

    it('convierte el error de llave foránea (23503) en 409', async () => {
      productRepository.findOne.mockResolvedValue(product);
      manager.remove.mockRejectedValue(
        new QueryFailedError('DELETE', [], { code: '23503' } as unknown as Error),
      );
      await expect(service.remove('1')).rejects.toThrow(ConflictException);
    });

    it('relanza cualquier otro error sin convertirlo', async () => {
      productRepository.findOne.mockResolvedValue(product);
      manager.remove.mockRejectedValue(new Error('boom'));
      await expect(service.remove('1')).rejects.toThrow('boom');
    });
  });
});
