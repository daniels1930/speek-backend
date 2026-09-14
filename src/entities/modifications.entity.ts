import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Car } from './car.entity';
import { ModificationCatalog } from './modificationcatalog.entity';
import { ModificationPhotos } from './modificationphotos.entity';
import { Product } from './product.entity';
import { Question } from './question.entity';

export enum ModificationStatus {
  Planned = 'planned',
  Installed = 'installed',
}

@Entity({ name: 'Modifications', schema: 'public' })
export class Modifications {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp with time zone', default: () => 'now()' })
  created_at: Date;

  @Column({ name: 'car_id', type: 'bigint', insert: false, update: false })
  car_id: string;

  @Column({ name: 'modification_catalog_id', type: 'bigint', insert: false, update: false })
  modification_catalog_id: string;

  @Column({ type: 'text', nullable: true })
  brand: string | null; // marca específica de esta instalación (puede variar aunque el tipo de catálogo sea el mismo)

  @Column({ name: 'install_date', type: 'date', nullable: true })
  install_date: string | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'numeric', nullable: true })
  price: string | null;

  @Column({ type: 'enum', enum: ModificationStatus, default: ModificationStatus.Planned })
  status: ModificationStatus;

  @Column({ name: 'product_id', type: 'bigint', nullable: true, insert: false, update: false })
  product_id: string | null;

  @ManyToOne(() => Car, (car) => car.modifications)
  @JoinColumn({ name: 'car_id' })
  car: Car;

  @ManyToOne(() => ModificationCatalog, (catalog) => catalog.modifications)
  @JoinColumn({ name: 'modification_catalog_id' })
  modification_catalog: ModificationCatalog;

  @ManyToOne(() => Product, (product) => product.modifications, { nullable: true })
  @JoinColumn({ name: 'product_id' })
  product: Product | null;

  @OneToMany(() => ModificationPhotos, (photo) => photo.modification)
  photos: ModificationPhotos[];

  @OneToMany(() => Question, (question) => question.modification)
  questions: Question[];
}
