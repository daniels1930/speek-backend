import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from './user.entity';

@Entity({ name: 'Followers', schema: 'public' })
export class Followers {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp with time zone', default: () => 'now()' })
  created_at: Date;

  @Column({ name: 'follower_user_id', type: 'bigint', insert: false, update: false })
  follower_user_id: string;

  @Column({ name: 'followed_user_id', type: 'bigint', insert: false, update: false })
  followed_user_id: string;

  @ManyToOne(() => User, (user) => user.following)
  @JoinColumn({ name: 'follower_user_id' })
  follower_user: User;

  @ManyToOne(() => User, (user) => user.followers)
  @JoinColumn({ name: 'followed_user_id' })
  followed_user: User;
}
