import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Question } from './question.entity';
import { User } from './user.entity';

@Entity({ name: 'Answers', schema: 'public' })
export class Answers {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp with time zone', default: () => 'now()' })
  created_at: Date;

  @Column({ name: 'question_id', type: 'bigint', insert: false, update: false })
  question_id: string;

  @Column({ name: 'user_id', type: 'uuid', insert: false, update: false })
  user_id: string;

  @Column({ name: 'answer_text', type: 'text' })
  answer_text: string;

  @ManyToOne(() => Question, (question) => question.answers)
  @JoinColumn({ name: 'question_id' })
  question: Question;

  @ManyToOne(() => User, (user) => user.answers)
  @JoinColumn({ name: 'user_id' })
  user: User;
}
