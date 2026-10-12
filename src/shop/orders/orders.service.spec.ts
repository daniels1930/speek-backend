import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { Cart } from '../../entities/cart.entity';
import { OrderStatus, Orders } from '../../entities/orders.entity';
import { User } from '../../entities/user.entity';

import { CreateOrderDto } from './dto/create-order.dto';
import { OrdersService } from './orders.service';

// Pruebas unitarias de OrdersService. La transacción se simula: el callback se ejecuta
// con un "manager" falso para poder comprobar qué hace dentro de ella.
describe('OrdersService', () => {
  let service: OrdersService;

  const ordersRepository = { find: jest.fn(), findOne: jest.fn(), save: jest.fn() };
  const userRepository = { findOneBy: jest.fn() };
  const cartRepositoryFromDataSource = { find: jest.fn() };
  const manager = { find: jest.fn(), query: jest.fn(), remove: jest.fn(), findOne: jest.fn() };
  const dataSource = {
    getRepository: jest.fn(() => cartRepositoryFromDataSource),
    transaction: jest.fn((callback: (m: typeof manager) => unknown) => callback(manager)),
  };

  const cartItems = [
    { quantity: 2, product: { id: '1', price: '10' } }, // 20
    { quantity: 1, product: { id: '2', price: '5.5' } }, // 5.5
  ];

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        { provide: getRepositoryToken(Orders), useValue: ordersRepository },
        { provide: getRepositoryToken(User), useValue: userRepository },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();
    service = module.get(OrdersService);
  });

  describe('preview', () => {
    it('rechaza un user_id inválido', async () => {
      await expect(service.preview('abc')).rejects.toThrow('user_id must be a valid id');
    });

    it('lanza 400 si el carrito está vacío', async () => {
      cartRepositoryFromDataSource.find.mockResolvedValue([]);
      await expect(service.preview('2')).rejects.toThrow('The cart is empty');
      expect(dataSource.getRepository).toHaveBeenCalledWith(Cart);
    });

    it('devuelve el resumen con el total y pide confirmación', async () => {
      cartRepositoryFromDataSource.find.mockResolvedValue(cartItems);
      const result = await service.preview('2');
      expect(result).toEqual({ items: cartItems, total: 25.5, confirmation_required: true });
    });
  });

  describe('create', () => {
    it('exige user_id', async () => {
      await expect(service.create({} as CreateOrderDto)).rejects.toThrow('user_id is required');
    });

    it('rechaza un user_id inválido', async () => {
      await expect(service.create({ user_id: '0' } as CreateOrderDto)).rejects.toThrow(BadRequestException);
    });

    it('lanza 404 si el usuario no existe', async () => {
      userRepository.findOneBy.mockResolvedValue(null);
      await expect(service.create({ user_id: '2' } as CreateOrderDto)).rejects.toThrow(NotFoundException);
    });

    it('lanza 400 si el carrito está vacío y no crea nada', async () => {
      userRepository.findOneBy.mockResolvedValue({ id: '2' });
      manager.find.mockResolvedValue([]);
      await expect(service.create({ user_id: '2' } as CreateOrderDto)).rejects.toThrow('The cart is empty');
      expect(manager.query).not.toHaveBeenCalled();
    });

    it('crea la orden, guarda los ítems con su precio, vacía el carrito y devuelve la orden', async () => {
      userRepository.findOneBy.mockResolvedValue({ id: '2' });
      manager.find.mockResolvedValue(cartItems);
      manager.query.mockResolvedValueOnce([{ id: '50' }]); // INSERT de la orden
      manager.query.mockResolvedValue([]); // INSERT de cada ítem
      manager.findOne.mockResolvedValue({ id: '50', total: '25.5' });

      const result = await service.create({ user_id: '2' } as CreateOrderDto);

      // 1 INSERT de la orden + 2 INSERT de ítems
      expect(manager.query).toHaveBeenCalledTimes(3);
      expect(manager.query.mock.calls[0][1]).toEqual(['2', '25.5', OrderStatus.Pending]);
      // el segundo parámetro es [orderId, productId, quantity, price_at_purchase]
      expect(manager.query.mock.calls[1][1]).toEqual(['50', '1', 2, '10']);
      expect(manager.remove).toHaveBeenCalledWith(cartItems); // se vacía el carrito
      expect(result).toEqual({ id: '50', total: '25.5' });
    });
  });

  describe('findByUser', () => {
    it('rechaza un id inválido', () => {
      expect(() => service.findByUser('x')).toThrow(BadRequestException);
    });

    it('lista las órdenes de la más nueva a la más vieja', async () => {
      ordersRepository.find.mockResolvedValue([]);
      await service.findByUser('2');
      expect(ordersRepository.find).toHaveBeenCalledWith(
        expect.objectContaining({ where: { user_id: '2' }, order: { created_at: 'DESC' } }),
      );
    });
  });

  describe('findOne', () => {
    const order = { id: '1', user_id: '2' };

    it('lanza 404 si no existe', async () => {
      ordersRepository.findOne.mockResolvedValue(null);
      await expect(service.findOne('1')).rejects.toThrow(NotFoundException);
    });

    it('sin usuario actual devuelve la orden (uso interno del servicio)', async () => {
      ordersRepository.findOne.mockResolvedValue(order);
      await expect(service.findOne('1')).resolves.toBe(order);
    });

    it('el comprador puede ver su propia orden', async () => {
      ordersRepository.findOne.mockResolvedValue(order);
      const buyer = { id: '2' } as unknown as User;
      await expect(service.findOne('1', buyer)).resolves.toBe(order);
    });

    it('otro usuario sin manage_shop recibe 403', async () => {
      ordersRepository.findOne.mockResolvedValue(order);
      const other = { id: '7', role: { role_permissions: [] } } as unknown as User;
      await expect(service.findOne('1', other)).rejects.toThrow(ForbiddenException);
    });

    it('el admin del shop (manage_shop) puede ver cualquier orden', async () => {
      ordersRepository.findOne.mockResolvedValue(order);
      const admin = {
        id: '7',
        role: { role_permissions: [{ permission: { code: 'manage_shop' } }] },
      } as unknown as User;
      await expect(service.findOne('1', admin)).resolves.toBe(order);
    });
  });

  describe('update', () => {
    it('rechaza un estado inválido', async () => {
      await expect(service.update('1', { status: 'enviado' as OrderStatus })).rejects.toThrow(BadRequestException);
    });

    it('no deja cambiar una orden que ya no está pendiente', async () => {
      ordersRepository.findOne.mockResolvedValue({ id: '1', status: 'completed' });
      await expect(service.update('1', { status: 'cancelled' as OrderStatus })).rejects.toThrow(
        'Only a pending order can have its status changed',
      );
    });

    it('cambia una orden pendiente a completada', async () => {
      ordersRepository.findOne.mockResolvedValue({ id: '1', status: OrderStatus.Pending });
      ordersRepository.save.mockResolvedValue({});
      await service.update('1', { status: 'completed' as OrderStatus });
      expect(ordersRepository.save).toHaveBeenCalledWith(expect.objectContaining({ status: 'completed' }));
    });
  });

  describe('remove', () => {
    it('lanza 404 si la orden no existe', async () => {
      ordersRepository.findOne.mockResolvedValue(null);
      await expect(service.remove('1')).rejects.toThrow(NotFoundException);
    });

    it('borra primero los ítems y luego la orden dentro de una transacción', async () => {
      const order = { id: '1', items: [{ id: '10' }] };
      ordersRepository.findOne.mockResolvedValue(order);
      manager.remove.mockResolvedValue(order);

      await service.remove('1');

      expect(manager.remove).toHaveBeenNthCalledWith(1, order.items);
      expect(manager.remove).toHaveBeenNthCalledWith(2, order);
    });
  });
});
