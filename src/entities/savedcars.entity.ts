import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Car } from './car.entity';
import { User } from './user.entity';

export enum SavedCarsContext {
  Favorite = 'favorite',
  DreamGarage = 'dream_garage',
  Following = 'following', // seguir un vehículo
}

@Entity({ name: 'SavedCars', schema: 'public' })
export class SavedCars {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp with time zone', default: () => 'now()' })
  created_at: Date;

  @Column({ name: 'user_id', type: 'bigint' })
  user_id: string;

  @Column({ name: 'car_id', type: 'bigint' })
  car_id: string;

  @Column({ type: 'enum', enum: SavedCarsContext, default: SavedCarsContext.Favorite })
  context: SavedCarsContext;

  @ManyToOne(() => User, (user) => user.saved_cars)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Car, (car) => car.saved_cars, { onDelete: 'CASCADE' }) // al borrar el vehículo desaparece de favoritos / Dream Garage
  @JoinColumn({ name: 'car_id' })
  car: Car;
}
