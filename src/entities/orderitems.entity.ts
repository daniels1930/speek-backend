import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Orders } from './orders.entity';
import { Product } from './product.entity';

@Entity({ name: 'OrderItems', schema: 'public' })
export class OrderItems {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @Column({ name: 'order_id', type: 'bigint', insert: false, update: false })
  order_id: string;

  @Column({ name: 'product_id', type: 'bigint', insert: false, update: false })
  product_id: string;

  @Column({ type: 'integer' })
  quantity: number;

  @Column({ name: 'price_at_purchase', type: 'numeric' })
  price_at_purchase: string;

  @ManyToOne(() => Orders, (order) => order.items)
  @JoinColumn({ name: 'order_id' })
  order: Orders;

  @ManyToOne(() => Product, (product) => product.order_items)
  @JoinColumn({ name: 'product_id' })
  product: Product;
}
