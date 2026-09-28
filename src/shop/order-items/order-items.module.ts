import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrderItemsService } from './order-items.service';
import { OrderItemsController } from './order-items.controller';
import { OrderItems } from '../../entities/orderitems.entity';
import { Orders } from '../../entities/orders.entity';
import { Product } from '../../entities/product.entity';

// Orders and Product are registered because, when creating an item, both must be checked to exist.

@Module({
  imports: [TypeOrmModule.forFeature([OrderItems, Orders, Product])],
  controllers: [OrderItemsController],
  providers: [OrderItemsService],
})
export class OrderItemsModule {}