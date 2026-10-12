import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { Cart } from '../../entities/cart.entity';
import { Product } from '../../entities/product.entity';
import { User } from '../../entities/user.entity';

import { CartService } from './cart.service';
import { CreateCartDto } from './dto/create-cart.dto';

// Pruebas unitarias de CartService con repositorios falsos.
describe('CartService', () => {
  let service: CartService;

  const cartRepository = {
    findOneBy: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
    query: jest.fn(),
  };
  const productRepository = { findOneBy: jest.fn() };
  const userRepository = { findOneBy: jest.fn() };

  // Usuario que viene en el token (req.user)
  const currentUser = { id: '2' } as unknown as User;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CartService,
        { provide: getRepositoryToken(Cart), useValue: cartRepository },
        { provide: getRepositoryToken(Product), useValue: productRepository },
        { provide: getRepositoryToken(User), useValue: userRepository },
      ],
    }).compile();
    service = module.get(CartService);
  });

  describe('create', () => {
    const dto = { user_id: '2', product_id: '5', quantity: 2 } as CreateCartDto;

    it('exige user_id y product_id', async () => {
      await expect(service.create({ user_id: '2' } as CreateCartDto)).rejects.toThrow(
        'user_id and product_id are required',
      );
    });

    it.each([0, -1, 1.5])('rechaza la cantidad %p', async (quantity) => {
      await expect(service.create({ ...dto, quantity } as CreateCartDto)).rejects.toThrow(BadRequestException);
    });

    it('rechaza un user_id que no es un id válido', async () => {
      await expect(service.create({ ...dto, user_id: 'abc' } as CreateCartDto)).rejects.toThrow(
        'user_id must be a valid id',
      );
    });

    it('lanza 404 si el usuario no existe', async () => {
      userRepository.findOneBy.mockResolvedValue(null);
      await expect(service.create(dto)).rejects.toThrow(NotFoundException);
    });

    it('lanza 404 si el producto no existe', async () => {
      userRepository.findOneBy.mockResolvedValue({ id: '2' });
      productRepository.findOneBy.mockResolvedValue(null);
      await expect(service.create(dto)).rejects.toThrow(NotFoundException);
    });

    it('si el producto ya estaba en el carrito, suma la cantidad en vez de crear otra fila', async () => {
      userRepository.findOneBy.mockResolvedValue({ id: '2' });
      productRepository.findOneBy.mockResolvedValue({ id: '5' });
      cartRepository.findOneBy.mockResolvedValue({ id: '9', quantity: 3 });
      cartRepository.save.mockImplementation((c: unknown) => Promise.resolve(c));

      const result = await service.create(dto);

      expect(result).toEqual({ id: '9', quantity: 5 }); // 3 + 2
      expect(cartRepository.query).not.toHaveBeenCalled();
    });

    it('si no estaba, inserta la fila con SQL directo (cantidad 1 por defecto)', async () => {
      userRepository.findOneBy.mockResolvedValue({ id: '2' });
      productRepository.findOneBy.mockResolvedValue({ id: '5' });
      cartRepository.findOneBy.mockResolvedValue(null);
      cartRepository.query.mockResolvedValue([{ id: '11' }]);
      cartRepository.findOne.mockResolvedValue({ id: '11' });

      await service.create({ user_id: '2', product_id: '5' } as CreateCartDto);

      expect(cartRepository.query).toHaveBeenCalledWith(expect.stringContaining('INSERT'), ['2', '5', 1]);
    });
  });

  describe('findByUser', () => {
    it('rechaza un id inválido', async () => {
      await expect(service.findByUser('0')).rejects.toThrow(BadRequestException);
    });

    it('calcula el total como suma de precio × cantidad', async () => {
      cartRepository.find.mockResolvedValue([
        { quantity: 2, product: { price: '10.5' } }, // 21
        { quantity: 1, product: { price: '4' } }, // 4
      ]);
      const result = await service.findByUser('2');
      expect(result.total).toBe(25);
      expect(result.items).toHaveLength(2);
    });

    it('un carrito vacío tiene total 0', async () => {
      cartRepository.find.mockResolvedValue([]);
      await expect(service.findByUser('2')).resolves.toEqual({ items: [], total: 0 });
    });
  });

  describe('update', () => {
    it('rechaza una cantidad inválida', async () => {
      await expect(service.update('1', { quantity: 0 }, currentUser)).rejects.toThrow(BadRequestException);
    });

    it('lanza 404 si el ítem no existe', async () => {
      cartRepository.findOneBy.mockResolvedValue(null);
      await expect(service.update('1', { quantity: 3 }, currentUser)).rejects.toThrow(NotFoundException);
    });

    it('lanza 403 si el carrito es de otro usuario', async () => {
      cartRepository.findOneBy.mockResolvedValue({ id: '1', user_id: '7', quantity: 1 });
      await expect(service.update('1', { quantity: 3 }, currentUser)).rejects.toThrow(ForbiddenException);
      expect(cartRepository.save).not.toHaveBeenCalled();
    });

    it('el dueño cambia la cantidad', async () => {
      cartRepository.findOneBy.mockResolvedValue({ id: '1', user_id: '2', quantity: 1 });
      cartRepository.save.mockImplementation((c: unknown) => Promise.resolve(c));
      const result = await service.update('1', { quantity: 4 }, currentUser);
      expect(result.quantity).toBe(4);
    });
  });

  describe('remove', () => {
    it('lanza 404 si el ítem no existe', async () => {
      cartRepository.findOneBy.mockResolvedValue(null);
      await expect(service.remove('1', currentUser)).rejects.toThrow(NotFoundException);
    });

    it('lanza 403 si el ítem es de otro usuario', async () => {
      cartRepository.findOneBy.mockResolvedValue({ id: '1', user_id: '7' });
      await expect(service.remove('1', currentUser)).rejects.toThrow(ForbiddenException);
    });

    it('el dueño elimina su ítem', async () => {
      const item = { id: '1', user_id: '2' };
      cartRepository.findOneBy.mockResolvedValue(item);
      cartRepository.remove.mockResolvedValue(item);
      await service.remove('1', currentUser);
      expect(cartRepository.remove).toHaveBeenCalledWith(item);
    });
  });
});
