import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { RolePermissions } from './rolepermissions.entity';
import { User } from './user.entity';

@Entity({ name: 'roles', schema: 'public' })
export class Roles {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp with time zone', default: () => 'now()' })
  created_at: Date;

  @Column({ type: 'text', unique: true })
  role_name: string;

  @OneToMany(() => User, (user) => user.role)
  users: User[];

  @OneToMany(() => RolePermissions, (rolePermission) => rolePermission.role)
  role_permissions: RolePermissions[];
}
