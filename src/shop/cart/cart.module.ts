import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CartService } from './cart.service';
import { CartController } from './cart.controller';
import { Cart } from '../../entities/cart.entity';
import { Product } from '../../entities/product.entity';
import { User } from '../../entities/user.entity';

// Product is registered to check that the product exists, and User to check that the
// user exists (it is only read here, never modified).

@Module({
  imports: [TypeOrmModule.forFeature([Cart, Product, User])],
  controllers: [CartController],
  providers: [CartService],
})
export class CartModule {}