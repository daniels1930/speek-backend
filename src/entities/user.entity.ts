import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, OneToOne, PrimaryColumn } from 'typeorm';
import { Answers } from './answers.entity';
import { Car } from './car.entity';
import { Cart } from './cart.entity';
import { Comments } from './comments.entity';
import { Followers } from './followers.entity';
import { Garage } from './garage.entity';
import { Group } from './group.entity';
import { GroupMembers } from './groupmembers.entity';
import { Likes } from './likes.entity';
import { Notifications } from './notifications.entity';
import { Orders } from './orders.entity';
import { Post } from './post.entity';
import { Question } from './question.entity';
import { Roles } from './roles.entity';
import { SavedCars } from './savedcars.entity';
import { SavedPost } from './savedpost.entity';

export enum UserStatus {
  Active = 'active',
  Suspended = 'suspended',
}

@Entity({ name: 'User', schema: 'public' })
export class User {
  @PrimaryColumn({ type: 'uuid' })
  id: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp with time zone', default: () => 'now()' })
  created_at: Date;

  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'text', unique: true })
  username: string;

  @Column({ type: 'text', unique: true })
  email: string;

  @Column({ type: 'text', nullable: true })
  picture: string | null;

  @Column({ type: 'text', nullable: true })
  bio: string | null;

  @Column({ name: 'role_id', type: 'bigint', default: 1, insert: false, update: false })
  role_id: string;

  @Column({ type: 'enum', enum: UserStatus, default: UserStatus.Active })
  status: UserStatus;

  @ManyToOne(() => Roles, (role) => role.users)
  @JoinColumn({ name: 'role_id' })
  role: Roles;

  @OneToOne(() => Garage, (garage) => garage.user)
  garage: Garage;

  @OneToMany(() => Car, (car) => car.user)
  cars: Car[];

  @OneToMany(() => Question, (question) => question.from_user)
  questions: Question[];

  @OneToMany(() => Answers, (answer) => answer.user)
  answers: Answers[];

  @OneToMany(() => Group, (group) => group.creator)
  groups_created: Group[];

  @OneToMany(() => GroupMembers, (groupMember) => groupMember.user)
  group_members: GroupMembers[];

  @OneToMany(() => Post, (post) => post.user)
  posts: Post[];

  @OneToMany(() => Likes, (like) => like.user)
  likes: Likes[];

  @OneToMany(() => Comments, (comment) => comment.user)
  comments: Comments[];

  @OneToMany(() => Followers, (follower) => follower.follower_user)
  following: Followers[];

  @OneToMany(() => Followers, (follower) => follower.followed_user)
  followers: Followers[];

  @OneToMany(() => SavedPost, (savedPost) => savedPost.user)
  saved_posts: SavedPost[];

  @OneToMany(() => SavedCars, (savedCar) => savedCar.user)
  saved_cars: SavedCars[];

  @OneToMany(() => Cart, (cart) => cart.user)
  cart_items: Cart[];

  @OneToMany(() => Orders, (order) => order.user)
  orders: Orders[];

  @OneToMany(() => Notifications, (notification) => notification.user)
  notifications: Notifications[];
}
