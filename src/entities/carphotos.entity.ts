import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Car } from './car.entity';

@Entity({ name: 'CarPhotos', schema: 'public' })
export class CarPhotos {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp with time zone', default: () => 'now()' })
  created_at: Date;

  @Column({ name: 'car_id', type: 'bigint', insert: false, update: false })
  car_id: string;

  @Column({ name: 'photo_url', type: 'text' })
  photo_url: string;

  @ManyToOne(() => Car, (car) => car.photos)
  @JoinColumn({ name: 'car_id' })
  car: Car;
}
