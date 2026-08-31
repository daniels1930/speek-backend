import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Product } from './product.entity';

@Entity({ name: 'ProductPhotos', schema: 'public' })
export class ProductPhotos {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @Column({ name: 'product_id', type: 'bigint', insert: false, update: false })
  product_id: string;

  @Column({ name: 'photo_url', type: 'text' })
  photo_url: string;

  @ManyToOne(() => Product, (product) => product.photos)
  @JoinColumn({ name: 'product_id' })
  product: Product;
}
