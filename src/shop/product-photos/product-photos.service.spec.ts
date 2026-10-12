import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { Product } from '../../entities/product.entity';
import { ProductPhotos } from '../../entities/productphotos.entity';

import { ProductPhotosService } from './product-photos.service';

// Pruebas unitarias de ProductPhotosService con repositorios falsos.
describe('ProductPhotosService', () => {
  let service: ProductPhotosService;

  const photosRepository = {
    query: jest.fn(),
    find: jest.fn(),
    findOneBy: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
  };
  const productRepository = { findOneBy: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductPhotosService,
        { provide: getRepositoryToken(ProductPhotos), useValue: photosRepository },
        { provide: getRepositoryToken(Product), useValue: productRepository },
      ],
    }).compile();
    service = module.get(ProductPhotosService);
  });

  describe('create', () => {
    it('exige product_id', async () => {
      await expect(service.create({ product_id: '', photo_url: 'http://a.com/x.jpg' })).rejects.toThrow(
        'product_id is required',
      );
    });

    it('rechaza una URL vacía', async () => {
      await expect(service.create({ product_id: '1', photo_url: '  ' })).rejects.toThrow('photo_url is required');
    });

    it('lanza 404 si el producto no existe', async () => {
      productRepository.findOneBy.mockResolvedValue(null);
      await expect(service.create({ product_id: '9', photo_url: 'http://a.com/x.jpg' })).rejects.toThrow(
        NotFoundException,
      );
    });

    it('inserta la foto con SQL directo (URL sin espacios) y devuelve la foto recargada', async () => {
      productRepository.findOneBy.mockResolvedValue({ id: '1' });
      photosRepository.query.mockResolvedValue([{ id: '7' }]);
      photosRepository.findOneBy.mockResolvedValue({ id: '7', photo_url: 'http://a.com/x.jpg' });

      const result = await service.create({ product_id: '1', photo_url: ' http://a.com/x.jpg ' });

      expect(photosRepository.query).toHaveBeenCalledWith(expect.stringContaining('INSERT'), [
        '1',
        'http://a.com/x.jpg',
      ]);
      expect(result).toEqual({ id: '7', photo_url: 'http://a.com/x.jpg' });
    });
  });

  describe('findAll', () => {
    it('sin productId lista todas las fotos', async () => {
      photosRepository.find.mockResolvedValue([]);
      await service.findAll();
      expect(photosRepository.find).toHaveBeenCalledWith({ where: {}, order: { id: 'ASC' } });
    });

    it('con productId filtra por producto', async () => {
      photosRepository.find.mockResolvedValue([]);
      await service.findAll('3');
      expect(photosRepository.find).toHaveBeenCalledWith({ where: { product_id: '3' }, order: { id: 'ASC' } });
    });
  });

  describe('findOne', () => {
    it('devuelve la foto', async () => {
      photosRepository.findOneBy.mockResolvedValue({ id: '1' });
      await expect(service.findOne('1')).resolves.toEqual({ id: '1' });
    });

    it('lanza 404 si no existe', async () => {
      photosRepository.findOneBy.mockResolvedValue(null);
      await expect(service.findOne('1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('cambia la URL (sin espacios sobrantes)', async () => {
      photosRepository.findOneBy.mockResolvedValue({ id: '1', photo_url: 'old' });
      photosRepository.save.mockImplementation((p: unknown) => Promise.resolve(p));

      const result = await service.update('1', { photo_url: ' http://b.com/y.jpg ' });

      expect(result.photo_url).toBe('http://b.com/y.jpg');
    });

    it('rechaza una URL vacía', async () => {
      photosRepository.findOneBy.mockResolvedValue({ id: '1', photo_url: 'old' });
      await expect(service.update('1', { photo_url: '' })).rejects.toThrow(BadRequestException);
    });

    it('si no se envía nada, guarda la foto sin cambios', async () => {
      photosRepository.findOneBy.mockResolvedValue({ id: '1', photo_url: 'old' });
      photosRepository.save.mockImplementation((p: unknown) => Promise.resolve(p));
      await expect(service.update('1', {})).resolves.toEqual({ id: '1', photo_url: 'old' });
    });
  });

  describe('remove', () => {
    it('lanza 404 si la foto no existe', async () => {
      photosRepository.findOneBy.mockResolvedValue(null);
      await expect(service.remove('1')).rejects.toThrow(NotFoundException);
    });

    it('elimina la foto', async () => {
      const photo = { id: '1' };
      photosRepository.findOneBy.mockResolvedValue(photo);
      photosRepository.remove.mockResolvedValue(photo);
      await service.remove('1');
      expect(photosRepository.remove).toHaveBeenCalledWith(photo);
    });
  });
});
