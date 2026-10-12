import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { Orders } from '../../entities/orders.entity';
import { User } from '../../entities/user.entity';

// User is registered only to check that the buyer exists (it is only read, never modified).
// Cart and OrderItems are handled inside a transaction through the manager.

@Module({
  imports: [TypeOrmModule.forFeature([Orders, User])],
  controllers: [OrdersController],
  providers: [OrdersService],
})
export class OrdersModule {}