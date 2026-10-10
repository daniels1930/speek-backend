import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { GroupMembers } from './groupmembers.entity';
import { Post } from './post.entity';
import { User } from './user.entity';

@Entity({ name: 'Group', schema: 'public' })
export class Group {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp with time zone', default: () => 'now()' })
  created_at: Date;

  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'creator_id', type: 'bigint', insert: false, update: false })
  creator_id: string;

  @Column({ type: 'text', nullable: true })
  photo: string | null;

  @Column({ name: 'related_brand', type: 'text', nullable: true })
  related_brand: string | null;

  @ManyToOne(() => User, (user) => user.groups_created)
  @JoinColumn({ name: 'creator_id' })
  creator: User;

  @OneToMany(() => GroupMembers, (groupMember) => groupMember.group)
  members: GroupMembers[];

  @OneToMany(() => Post, (post) => post.group)
  posts: Post[];
}
