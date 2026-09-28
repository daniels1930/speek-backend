import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OrderItems } from '../../entities/orderitems.entity';
import { Orders } from '../../entities/orders.entity';
import { Product } from '../../entities/product.entity';
import { CreateOrderItemDto } from './dto/create-order-item.dto';
import { UpdateOrderItemDto } from './dto/update-order-item.dto';

// Logic for the items of an order: each row says which product was bought, how many, and at what price.
// Note: if an item is added, changed or deleted by hand, the order total is NOT recalculated;
// the total is computed only once, at checkout (POST /orders).

@Injectable()
export class OrderItemsService {
  constructor(
    @InjectRepository(OrderItems)
    private readonly itemsRepository: Repository<OrderItems>,
    @InjectRepository(Orders)
    private readonly ordersRepository: Repository<Orders>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
  ) {}

  // The quantity must be an integer of 1 or more.
  private validarCantidad(quantity: number) {
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new BadRequestException('La cantidad debe ser un número entero mayor o igual a 1');
    }
  }

  // The price must be a number greater than or equal to 0.
  private validarPrecio(price: string) {
    if (`${price}`.trim() === '' || isNaN(Number(price)) || Number(price) < 0) {
      throw new BadRequestException('price_at_purchase debe ser un número mayor o igual a 0');
    }
  }

  // Creates an order item. Checks that both the order and the product exist .
  // If price_at_purchase is not sent, it uses the product's current price.

  async create(dto: CreateOrderItemDto) {
    if (!dto.order_id || !dto.product_id) {
      throw new BadRequestException('order_id y product_id son obligatorios');
    }
    this.validarCantidad(dto.quantity);

    const order = await this.ordersRepository.findOneBy({ id: dto.order_id });
    if (!order) {
      throw new NotFoundException(`No existe un pedido con id ${dto.order_id}`);
    }
    const product = await this.productRepository.findOneBy({ id: dto.product_id });
    if (!product) {
      throw new NotFoundException(`No existe un producto con id ${dto.product_id}`);
    }

    const price = dto.price_at_purchase ?? product.price;
    this.validarPrecio(price);

    const item = this.itemsRepository.create({
      order,
      product,
      quantity: dto.quantity,
      price_at_purchase: price,
    });
    return this.itemsRepository.save(item);
  }

  // Lists items. With orderId it returns only that order's items; without it, all of them.
  findAll(orderId?: string) {
    return this.itemsRepository.find({
      where: orderId ? { order_id: orderId } : {},
      relations: { product: true },
      order: { id: 'ASC' },
    });
  }

  // Finds an item by id; responds 404 if it does not exist.
  async findOne(id: string) {
    const item = await this.itemsRepository.findOne({
      where: { id },
      relations: { product: true },
    });
    if (!item) {
      throw new NotFoundException(`No existe un ítem de pedido con id ${id}`);
    }
    return item;
  }

  // Changes the quantity and/or the stored price (only the fields that were sent).
  async update(id: string, dto: UpdateOrderItemDto) {
    const item = await this.findOne(id);
    if (dto.quantity !== undefined) {
      this.validarCantidad(dto.quantity);
      item.quantity = dto.quantity;
    }
    if (dto.price_at_purchase !== undefined) {
      this.validarPrecio(dto.price_at_purchase);
      item.price_at_purchase = dto.price_at_purchase;
    }
    return this.itemsRepository.save(item);
  }

  // Deletes an order item.
  async remove(id: string) {
    const item = await this.findOne(id);
    return this.itemsRepository.remove(item);
  }
}