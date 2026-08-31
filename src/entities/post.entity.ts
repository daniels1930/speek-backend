import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Car } from './car.entity';
import { Comments } from './comments.entity';
import { Group } from './group.entity';
import { Likes } from './likes.entity';
import { PostMedia } from './postmedia.entity';
import { SavedPost } from './savedpost.entity';
import { User } from './user.entity';

@Entity({ name: 'Post', schema: 'public' })
export class Post {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp with time zone', default: () => 'now()' })
  created_at: Date;

  @Column({ name: 'user_id', type: 'uuid', insert: false, update: false })
  user_id: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'car_id', type: 'bigint', nullable: true, insert: false, update: false })
  car_id: string | null;

  @Column({ name: 'group_id', type: 'bigint', nullable: true, insert: false, update: false })
  group_id: string | null;

  @ManyToOne(() => User, (user) => user.posts)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Car, (car) => car.posts, { nullable: true })
  @JoinColumn({ name: 'car_id' })
  car: Car | null;

  @ManyToOne(() => Group, (group) => group.posts, { nullable: true })
  @JoinColumn({ name: 'group_id' })
  group: Group | null;

  @OneToMany(() => PostMedia, (media) => media.post)
  media: PostMedia[];

  @OneToMany(() => Likes, (like) => like.post)
  likes: Likes[];

  @OneToMany(() => Comments, (comment) => comment.post)
  comments: Comments[];

  @OneToMany(() => SavedPost, (savedPost) => savedPost.post)
  saved_posts: SavedPost[];
}
