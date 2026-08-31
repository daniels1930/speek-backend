import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from './user.entity';

@Entity({ name: 'Notifications', schema: 'public' })
export class Notifications {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp with time zone', default: () => 'now()' })
  created_at: Date;

  @Column({ name: 'user_id', type: 'uuid', insert: false, update: false })
  user_id: string;

  @Column({ type: 'text' })
  type: string;

  @Column({ name: 'reference_type', type: 'text', nullable: true })
  reference_type: string | null;

  @Column({ name: 'reference_id', type: 'bigint', nullable: true })
  reference_id: string | null;

  @Column({ type: 'text' })
  message: string;

  @Column({ name: 'is_read', type: 'boolean', default: false })
  is_read: boolean;

  @ManyToOne(() => User, (user) => user.notifications)
  @JoinColumn({ name: 'user_id' })
  user: User;
}
