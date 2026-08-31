import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Cart } from './cart.entity';
import { Modifications } from './modifications.entity';
import { OrderItems } from './orderitems.entity';
import { ProductCategory } from './productcategory.entity';
import { ProductPhotos } from './productphotos.entity';

export enum ProductVehicleType {
  Carro = 'carro',
  Moto = 'moto',
}

@Entity({ name: 'Product', schema: 'public' })
export class Product {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp with time zone', default: () => 'now()' })
  created_at: Date;

  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'numeric' })
  price: string;

  @Column({ type: 'text', nullable: true })
  photo: string | null;

  @Column({ name: 'vehicle_type', type: 'enum', enum: ProductVehicleType, nullable: true })
  vehicle_type: ProductVehicleType | null;

  @Column({ name: 'category_id', type: 'bigint', nullable: true, insert: false, update: false })
  category_id: string | null;

  @ManyToOne(() => ProductCategory, (category) => category.products, { nullable: true })
  @JoinColumn({ name: 'category_id' })
  category: ProductCategory | null;

  @OneToMany(() => ProductPhotos, (photo) => photo.product)
  photos: ProductPhotos[];

  @OneToMany(() => Cart, (cart) => cart.product)
  cart_items: Cart[];

  @OneToMany(() => OrderItems, (orderItem) => orderItem.product)
  order_items: OrderItems[];

  @OneToMany(() => Modifications, (modification) => modification.product)
  modifications: Modifications[];
}
