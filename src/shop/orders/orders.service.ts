import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Cart } from '../../entities/cart.entity';
import { Orders, OrderStatus } from '../../entities/orders.entity';
import { User } from '../../entities/user.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';

// Los ids de usuario son bigint: texto de solo dígitos (ej. '2').
const ID_REGEX = /^[1-9]\d*$/;

// Order logic, meaning the confirmed purchase.
@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Orders)
    private readonly ordersRepository: Repository<Orders>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    // DataSource is the general database connection; it allows opening transactions.
    private readonly dataSource: DataSource,
  ) {}

  // resumen que el frontend muestra antes de que el usuario confirme la compra.
  async preview(userId: string) {
    if (!ID_REGEX.test(userId)) {
      throw new BadRequestException('user_id must be a valid id');
    }
    const cartItems = await this.dataSource.getRepository(Cart).find({
      where: { user_id: userId },
      relations: { product: true },
    });
    if (cartItems.length === 0) {
      throw new BadRequestException('The cart is empty');
    }
    const total = cartItems.reduce(
      (sum, item) => sum + Number(item.product.price) * item.quantity,
      0,
    );
    return { items: cartItems, total, confirmation_required: true };
  }

  // Turns a user's cart into an order after the client confirms the preview. Everything happens inside a transaction:
  // if anything fails halfway, everything is rolled back, so we never end up with an order
  // without items or a half-emptied cart. 

  async create(dto: CreateOrderDto) {
    if (!dto.user_id) {
      throw new BadRequestException('user_id is required');
    }
    if (!ID_REGEX.test(dto.user_id)) {
      throw new BadRequestException('user_id must be a valid id');
    }
    const user = await this.userRepository.findOneBy({ id: dto.user_id });
    if (!user) {
      throw new NotFoundException(`User with id ${dto.user_id} not found`);
    }

    return this.dataSource.transaction(async (manager) => {
      const cartItems = await manager.find(Cart, {
        where: { user_id: dto.user_id },
        relations: { product: true },
      });
      if (cartItems.length === 0) {
        throw new BadRequestException('The cart is empty');
      }

      // Total = sum of (price × quantity)
      const total = cartItems.reduce(
        (suma, item) => suma + Number(item.product.price) * item.quantity,
        0,
      );

      // The order is inserted first to get its id
      const filas = await manager.query(
        'INSERT INTO "public"."Orders"("user_id", "total", "status") VALUES ($1, $2, $3) RETURNING "id"',
        [dto.user_id, String(total), OrderStatus.Pending],
      );
      const orderId = filas[0].id;

      // The price at that moment is stored (price_at_purchase): if the product's price
      // changes later, the old order keeps what was actually paid.
      for (const item of cartItems) {
        await manager.query(
          'INSERT INTO "public"."OrderItems"("order_id", "product_id", "quantity", "price_at_purchase") VALUES ($1, $2, $3, $4)',
          [orderId, item.product.id, item.quantity, item.product.price],
        );
      }

      // Purchase done: the cart is emptied
      await manager.remove(cartItems);

      // The full order is returned, with its items and products
      return manager.findOne(Orders, {
        where: { id: orderId },
        relations: { items: { product: true } },
      });
    });
  }

  // Lists a user's orders, from newest to oldest.
  findByUser(userId: string) {
    if (!ID_REGEX.test(userId)) {
      throw new BadRequestException('user_id must be a valid id');
    }
    return this.ordersRepository.find({
      where: { user_id: userId },
      relations: { items: { product: true } },
      order: { created_at: 'DESC' },
    });
  }

  // Finds an order by id with its items; responds 404 if it does not exist.
  async findOne(id: string, currentUser?: User) {
    const order = await this.ordersRepository.findOne({
      where: { id },
      relations: { items: { product: true } },
    });
    if (!order) {
      throw new NotFoundException(`Order with id ${id} not found`);
    }
    // only the buyer or the shop admin (manage_shop) can see an order
    if (
      currentUser &&
      order.user_id !== currentUser.id &&
      !currentUser.role?.role_permissions?.some(
        (rolePermission) => rolePermission.permission.code === 'manage_shop',
      )
    ) {
      throw new ForbiddenException('You can only view your own orders');
    }
    return order;
  }

  // Changes an order's status. Since there is no payment gateway, the order starts as 'pending'
  // and is moved to 'completed' or 'cancelled' manually. Once it stops being 'pending' it cannot change again.
  
  async update(id: string, dto: UpdateOrderDto) {
    if (!Object.values(OrderStatus).includes(dto.status)) {
      throw new BadRequestException("status must be 'pending', 'completed', or 'cancelled'");
    }
    const order = await this.findOne(id);
    if (order.status !== OrderStatus.Pending) {
      throw new BadRequestException('Only a pending order can have its status changed');
    }
    order.status = dto.status;
    await this.ordersRepository.save(order);
    return this.findOne(id);
  }

  // Deletes an order together with its items, in a transaction. The items are deleted
  // first because they depend on the order.
  async remove(id: string) {
    const order = await this.findOne(id);
    return this.dataSource.transaction(async (manager) => {
      await manager.remove(order.items);
      return manager.remove(order);
    });
  }
}
