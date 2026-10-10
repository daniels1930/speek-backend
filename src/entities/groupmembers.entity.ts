import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Group } from './group.entity';
import { User } from './user.entity';

@Entity({ name: 'GroupMembers', schema: 'public' })
export class GroupMembers {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @Column({ name: 'group_id', type: 'bigint', insert: false, update: false })
  group_id: string;

  @Column({ name: 'user_id', type: 'bigint', insert: false, update: false })
  user_id: string;

  @Column({ name: 'joined_at', type: 'timestamp with time zone', default: () => 'now()' })
  joined_at: Date;

  @ManyToOne(() => Group, (group) => group.members)
  @JoinColumn({ name: 'group_id' })
  group: Group;

  @ManyToOne(() => User, (user) => user.group_members)
  @JoinColumn({ name: 'user_id' })
  user: User;
}
