import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Post } from './post.entity';

export enum PostMediaType {
  Photo = 'photo',
  Video = 'video',
}

@Entity({ name: 'PostMedia', schema: 'public' })
export class PostMedia {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @Column({ name: 'post_id', type: 'bigint', insert: false, update: false })
  post_id: string;

  @Column({ name: 'media_url', type: 'text' })
  media_url: string;

  @Column({ name: 'media_type', type: 'enum', enum: PostMediaType })
  media_type: PostMediaType;

  @ManyToOne(() => Post, (post) => post.media)
  @JoinColumn({ name: 'post_id' })
  post: Post;
}
