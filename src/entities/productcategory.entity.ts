import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Product } from './product.entity';

@Entity({ name: 'ProductCategory', schema: 'public' })
export class ProductCategory {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @Column({ type: 'text', unique: true })
  name: string;

  @OneToMany(() => Product, (product) => product.category)
  products: Product[];
}
