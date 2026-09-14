import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { RolePermissions } from './rolepermissions.entity';

@Entity({ name: 'Permissions', schema: 'public' })
export class Permissions {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @Column({ type: 'text', unique: true })
  code: string; // ej: 'suspend_user', 'delete_post', 'manage_roles'

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @OneToMany(() => RolePermissions, (rolePermission) => rolePermission.permission)
  role_permissions: RolePermissions[];
}
