import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { Answers } from './answers.entity';
import { User } from './user.entity';

// Like a una respuesta de las preguntas de un vehículo (uno por usuario)
@Entity({ name: 'AnswerLikes', schema: 'public' })
@Unique(['answer_id', 'user_id'])
export class AnswerLikes {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp with time zone', default: () => 'now()' })
  created_at: Date;

  @Column({ name: 'answer_id', type: 'bigint' })
  answer_id: string;

  @Column({ name: 'user_id', type: 'bigint' })
  user_id: string;

  // al borrar la respuesta se van sus likes
  @ManyToOne(() => Answers, (answer) => answer.likes, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'answer_id' })
  answer: Answers;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;
}
