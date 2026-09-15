import { Module } from '@nestjs/common';
import { ShopService } from './shop.service';
import { ShopController } from './shop.controller';
import { ProductCategoryModule } from './product-category/product-category.module';
import { ProductModule } from './product/product.module';
import { ProductPhotosModule } from './product-photos/product-photos.module';
import { CartModule } from './cart/cart.module';
import { OrdersModule } from './orders/orders.module';
import { OrderItemsModule } from './order-items/order-items.module';

@Module({
  controllers: [ShopController],
  providers: [ShopService],
  imports: [ProductCategoryModule, ProductModule, ProductPhotosModule, CartModule, OrdersModule, OrderItemsModule],
})
export class ShopModule {}
