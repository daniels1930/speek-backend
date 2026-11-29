import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { AnswerLikes } from './answerlikes.entity';
import { Question } from './question.entity';
import { User } from './user.entity';

@Entity({ name: 'Answers', schema: 'public' })
export class Answers {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp with time zone', default: () => 'now()' })
  created_at: Date;

  @Column({ name: 'question_id', type: 'bigint' })
  question_id: string;

  @Column({ name: 'user_id', type: 'bigint' })
  user_id: string;

  @Column({ name: 'answer_text', type: 'text' })
  answer_text: string;

  // respuesta a otra respuesta (un solo nivel); null = respuesta directa a la pregunta
  @Column({ name: 'parent_id', type: 'bigint', nullable: true })
  parent_id: string | null;

  @ManyToOne(() => Question, (question) => question.answers)
  @JoinColumn({ name: 'question_id' })
  question: Question;

  @ManyToOne(() => User, (user) => user.answers)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @OneToMany(() => AnswerLikes, (like) => like.answer)
  likes: AnswerLikes[];
}
