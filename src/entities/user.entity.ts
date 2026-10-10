import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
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
  Closed = 'closed', // el usuario cerró su cuenta
}

@Entity({ name: 'User', schema: 'public' })
export class User {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp with time zone', default: () => 'now()' })
  created_at: Date;

  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'text', unique: true })
  username: string;

  // select: false -> el correo no sale en las relaciones (dueño de un carro, autor de un post...);
  // solo se pide a propósito donde corresponde (login, mi perfil, admin)
  @Column({ type: 'text', unique: true, select: false })
  email: string;

  @Column({ type: 'text', nullable: true })
  picture: string | null;

  @Column({ type: 'text', nullable: true })
  bio: string | null;

  // datos internos de la cuenta: select: false -> no salen en las relaciones públicas
  // (dueño de un carro, autor de un post...); UserService los pide donde se necesitan
  @Column({ name: 'role_id', type: 'bigint', default: 1, select: false })
  role_id: string;

  @Column({ type: 'enum', enum: UserStatus, default: UserStatus.Active, select: false })
  status: UserStatus;

  // aumenta al cerrar sesión para invalidar los JWT emitidos antes.
  @Column({ name: 'token_version', type: 'integer', default: 0, select: false })
  token_version: number;

  // la API guarda la respuesta del onboarding inicial.
  @Column({ name: 'has_completed_onboarding', type: 'boolean', default: false, select: false })
  has_completed_onboarding: boolean;

  @Column({ name: 'has_vehicle', type: 'boolean', nullable: true, select: false })
  has_vehicle: boolean | null;

  // select: false -> nunca sale en las consultas (ni en relaciones); el login la pide a propósito
  @Column({ name: 'password_hash', type: 'text', nullable: true, select: false })
  password_hash: string | null;

  // recuperar contraseña (se guarda el hash del token, no el token)
  @Column({ name: 'reset_password_token', type: 'text', nullable: true, select: false })
  reset_password_token: string | null;

  @Column({ name: 'reset_password_expires', type: 'timestamp with time zone', nullable: true, select: false })
  reset_password_expires: Date | null;

  // privacidad -> qué ven los demás en mi perfil
  @Column({ name: 'show_email', type: 'boolean', default: false, select: false })
  show_email: boolean;

  @Column({ name: 'show_vehicles', type: 'boolean', default: true, select: false })
  show_vehicles: boolean;

  @Column({ name: 'show_posts', type: 'boolean', default: true, select: false })
  show_posts: boolean;

  @Column({ name: 'show_groups', type: 'boolean', default: true, select: false })
  show_groups: boolean;

  // qué notificaciones quiero recibir
  @Column({ name: 'notify_questions', type: 'boolean', default: true, select: false })
  notify_questions: boolean;

  @Column({ name: 'notify_follows', type: 'boolean', default: true, select: false })
  notify_follows: boolean;

  @Column({ name: 'notify_comments', type: 'boolean', default: true, select: false })
  notify_comments: boolean;

  @Column({ name: 'notify_likes', type: 'boolean', default: true, select: false })
  notify_likes: boolean;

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
