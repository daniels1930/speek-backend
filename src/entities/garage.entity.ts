import { Column, CreateDateColumn, Entity, JoinColumn, OneToMany, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Car } from './car.entity';
import { User } from './user.entity';

@Entity({ name: 'Garage', schema: 'public' })
export class Garage {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp with time zone', default: () => 'now()' })
  created_at: Date;

  @Column({ name: 'user_id', type: 'uuid', unique: true, insert: false, update: false })
  user_id: string;

  @OneToOne(() => User, (user) => user.garage)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @OneToMany(() => Car, (car) => car.garage)
  cars: Car[];
}
