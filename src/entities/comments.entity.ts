import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Post } from './post.entity';
import { User } from './user.entity';

@Entity({ name: 'Comments', schema: 'public' })
export class Comments {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp with time zone', default: () => 'now()' })
  created_at: Date;

  @Column({ name: 'post_id', type: 'bigint', insert: false, update: false })
  post_id: string;

  @Column({ name: 'user_id', type: 'uuid', insert: false, update: false })
  user_id: string;

  @Column({ name: 'parent_comment_id', type: 'bigint', nullable: true, insert: false, update: false })
  parent_comment_id: string | null;

  @Column({ type: 'text' })
  content: string;

  @ManyToOne(() => Post, (post) => post.comments)
  @JoinColumn({ name: 'post_id' })
  post: Post;

  @ManyToOne(() => User, (user) => user.comments)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Comments, (comment) => comment.replies, { nullable: true })
  @JoinColumn({ name: 'parent_comment_id' })
  parent_comment: Comments | null;

  @OneToMany(() => Comments, (comment) => comment.parent_comment)
  replies: Comments[];
}
