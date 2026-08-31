import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Post } from './post.entity';
import { User } from './user.entity';

@Entity({ name: 'SavedPost', schema: 'public' })
export class SavedPost {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp with time zone', default: () => 'now()' })
  created_at: Date;

  @Column({ name: 'user_id', type: 'uuid', insert: false, update: false })
  user_id: string;

  @Column({ name: 'post_id', type: 'bigint', insert: false, update: false })
  post_id: string;

  @ManyToOne(() => User, (user) => user.saved_posts)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Post, (post) => post.saved_posts)
  @JoinColumn({ name: 'post_id' })
  post: Post;
}
