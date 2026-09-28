import { OrderStatus } from '../../../entities/orders.entity';

// When updating an order, only its status can change.

export class UpdateOrderDto {
  status: OrderStatus; // 'pending' | 'completed' | 'cancelled'
}