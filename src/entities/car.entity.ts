import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { CarPhotos } from './carphotos.entity';
import { Garage } from './garage.entity';
import { Modifications } from './modifications.entity';
import { Post } from './post.entity';
import { Question } from './question.entity';
import { SavedCars } from './savedcars.entity';
import { User } from './user.entity';

export enum CarType {
  Carro = 'carro',
  Moto = 'moto',
}

@Entity({ name: 'Car', schema: 'public' })
export class Car {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp with time zone', default: () => 'now()' })
  created_at: Date;

  @Column({ name: 'user_id', type: 'bigint' })
  user_id: string;

  @Column({ name: 'garage_id', type: 'bigint', nullable: true })
  garage_id: string | null;

  @Column({ type: 'text', nullable: true }) // nombre asignado por el usuario (nullable solo para no romper filas existentes)
  name: string | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'enum', enum: CarType })
  type: CarType;

  @Column({ type: 'text' })
  brand: string;

  @Column({ type: 'text' })
  model: string;

  @Column({ type: 'text', nullable: true })
  generation: string | null;

  @Column({ type: 'integer', nullable: true })
  year: number | null;

  @Column({ type: 'text', nullable: true })
  color: string | null;

  @Column({ type: 'text', nullable: true })
  motor: string | null;

  @Column({ type: 'text', nullable: true })
  potence: string | null;

  @Column({ type: 'text', nullable: true })
  transmission: string | null;

  @Column({ type: 'text', nullable: true })
  traction: string | null;

  @Column({ type: 'integer', nullable: true })
  kilometraje: number | null;

  @Column({ type: 'text', nullable: true })
  photo: string | null;

  @Column({ name: 'is_principal', type: 'boolean', default: false })
  is_principal: boolean;

  @ManyToOne(() => User, (user) => user.cars)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Garage, (garage) => garage.cars, { nullable: true })
  @JoinColumn({ name: 'garage_id' })
  garage: Garage | null;

  @OneToMany(() => CarPhotos, (carPhoto) => carPhoto.car)
  photos: CarPhotos[];

  @OneToMany(() => Modifications, (modification) => modification.car)
  modifications: Modifications[];

  @OneToMany(() => Question, (question) => question.car)
  questions: Question[];

  @OneToMany(() => Post, (post) => post.car)
  posts: Post[];

  @OneToMany(() => SavedCars, (savedCar) => savedCar.car)
  saved_cars: SavedCars[];
}
