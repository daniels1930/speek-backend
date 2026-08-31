import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Answers } from './answers.entity';
import { Car } from './car.entity';
import { Modifications } from './modifications.entity';
import { User } from './user.entity';

@Entity({ name: 'Question', schema: 'public' })
export class Question {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp with time zone', default: () => 'now()' })
  created_at: Date;

  @Column({ type: 'text' })
  titulo: string;

  @Column({ name: 'question_text', type: 'text' })
  question_text: string;

  @Column({ name: 'car_id', type: 'bigint', insert: false, update: false })
  car_id: string;

  @Column({ name: 'from_user_id', type: 'uuid', insert: false, update: false })
  from_user_id: string;

  @Column({ name: 'modification_id', type: 'bigint', nullable: true, insert: false, update: false })
  modification_id: string | null;

  @ManyToOne(() => Car, (car) => car.questions)
  @JoinColumn({ name: 'car_id' })
  car: Car;

  @ManyToOne(() => User, (user) => user.questions)
  @JoinColumn({ name: 'from_user_id' })
  from_user: User;

  @ManyToOne(() => Modifications, (modification) => modification.questions, { nullable: true })
  @JoinColumn({ name: 'modification_id' })
  modification: Modifications | null;

  @OneToMany(() => Answers, (answer) => answer.question)
  answers: Answers[];
}
