import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { OrderItems } from '../../entities/orderitems.entity';
import { Orders } from '../../entities/orders.entity';
import { Product } from '../../entities/product.entity';

import { CreateOrderItemDto } from './dto/create-order-item.dto';
import { OrderItemsService } from './order-items.service';

// Pruebas unitarias de OrderItemsService con repositorios falsos.
describe('OrderItemsService', () => {
  let service: OrderItemsService;

  const itemsRepository = { query: jest.fn(), find: jest.fn(), findOne: jest.fn(), save: jest.fn(), remove: jest.fn() };
  const ordersRepository = { findOneBy: jest.fn() };
  const productRepository = { findOneBy: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrderItemsService,
        { provide: getRepositoryToken(OrderItems), useValue: itemsRepository },
        { provide: getRepositoryToken(Orders), useValue: ordersRepository },
        { provide: getRepositoryToken(Product), useValue: productRepository },
      ],
    }).compile();
    service = module.get(OrderItemsService);
  });

  describe('create', () => {
    const dto = { order_id: '1', product_id: '2', quantity: 3 } as CreateOrderItemDto;

    it('exige order_id y product_id', async () => {
      await expect(service.create({ quantity: 1 } as CreateOrderItemDto)).rejects.toThrow(
        'order_id and product_id are required',
      );
    });

    it.each([0, -2, 2.5])('rechaza la cantidad %p', async (quantity) => {
      await expect(service.create({ ...dto, quantity } as CreateOrderItemDto)).rejects.toThrow(BadRequestException);
    });

    it('lanza 404 si la orden no existe', async () => {
      ordersRepository.findOneBy.mockResolvedValue(null);
      await expect(service.create(dto)).rejects.toThrow(NotFoundException);
    });

    it('lanza 404 si el producto no existe', async () => {
      ordersRepository.findOneBy.mockResolvedValue({ id: '1' });
      productRepository.findOneBy.mockResolvedValue(null);
      await expect(service.create(dto)).rejects.toThrow(NotFoundException);
    });

    it.each(['abc', '-1', ' '])('rechaza el precio %p', async (price_at_purchase) => {
      ordersRepository.findOneBy.mockResolvedValue({ id: '1' });
      productRepository.findOneBy.mockResolvedValue({ id: '2', price: '10' });
      await expect(service.create({ ...dto, price_at_purchase } as CreateOrderItemDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('si no se envía precio usa el precio actual del producto', async () => {
      ordersRepository.findOneBy.mockResolvedValue({ id: '1' });
      productRepository.findOneBy.mockResolvedValue({ id: '2', price: '10' });
      itemsRepository.query.mockResolvedValue([{ id: '8' }]);
      itemsRepository.findOne.mockResolvedValue({ id: '8' });

      await service.create(dto);

      // parámetros: [order_id, product_id, quantity, price]
      expect(itemsRepository.query).toHaveBeenCalledWith(expect.stringContaining('INSERT'), ['1', '2', 3, '10']);
    });

    it('si se envía un precio, usa ese precio', async () => {
      ordersRepository.findOneBy.mockResolvedValue({ id: '1' });
      productRepository.findOneBy.mockResolvedValue({ id: '2', price: '10' });
      itemsRepository.query.mockResolvedValue([{ id: '8' }]);
      itemsRepository.findOne.mockResolvedValue({ id: '8' });

      await service.create({ ...dto, price_at_purchase: '7.5' } as CreateOrderItemDto);

      expect(itemsRepository.query.mock.calls[0][1]).toEqual(['1', '2', 3, '7.5']);
    });
  });

  describe('findAll', () => {
    it('sin orderId lista todos los ítems', async () => {
      itemsRepository.find.mockResolvedValue([]);
      await service.findAll();
      expect(itemsRepository.find).toHaveBeenCalledWith(expect.objectContaining({ where: {} }));
    });

    it('con orderId filtra por orden', async () => {
      itemsRepository.find.mockResolvedValue([]);
      await service.findAll('4');
      expect(itemsRepository.find).toHaveBeenCalledWith(expect.objectContaining({ where: { order_id: '4' } }));
    });
  });

  describe('findOne', () => {
    it('devuelve el ítem', async () => {
      itemsRepository.findOne.mockResolvedValue({ id: '1' });
      await expect(service.findOne('1')).resolves.toEqual({ id: '1' });
    });

    it('lanza 404 si no existe', async () => {
      itemsRepository.findOne.mockResolvedValue(null);
      await expect(service.findOne('1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    beforeEach(() => {
      itemsRepository.findOne.mockResolvedValue({ id: '1', quantity: 1, price_at_purchase: '10' });
      itemsRepository.save.mockImplementation((i: unknown) => Promise.resolve(i));
    });

    it('cambia solo la cantidad', async () => {
      const result = await service.update('1', { quantity: 5 });
      expect(result).toEqual({ id: '1', quantity: 5, price_at_purchase: '10' });
    });

    it('cambia solo el precio', async () => {
      const result = await service.update('1', { price_at_purchase: '12' });
      expect(result).toEqual({ id: '1', quantity: 1, price_at_purchase: '12' });
    });

    it('rechaza una cantidad inválida', async () => {
      await expect(service.update('1', { quantity: 0 })).rejects.toThrow(BadRequestException);
    });

    it('rechaza un precio inválido', async () => {
      await expect(service.update('1', { price_at_purchase: '-3' })).rejects.toThrow(BadRequestException);
    });
  });

  describe('remove', () => {
    it('lanza 404 si no existe', async () => {
      itemsRepository.findOne.mockResolvedValue(null);
      await expect(service.remove('1')).rejects.toThrow(NotFoundException);
    });

    it('elimina el ítem', async () => {
      const item = { id: '1' };
      itemsRepository.findOne.mockResolvedValue(item);
      itemsRepository.remove.mockResolvedValue(item);
      await service.remove('1');
      expect(itemsRepository.remove).toHaveBeenCalledWith(item);
    });
  });
});

