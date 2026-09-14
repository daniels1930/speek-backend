import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { Permissions } from './permissions.entity';
import { Roles } from './roles.entity';

@Entity({ name: 'RolePermissions', schema: 'public' })
@Unique(['role_id', 'permission_id'])
export class RolePermissions {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @Column({ name: 'role_id', type: 'bigint', insert: false, update: false })
  role_id: string;

  @Column({ name: 'permission_id', type: 'bigint', insert: false, update: false })
  permission_id: string;

  @ManyToOne(() => Roles, (role) => role.role_permissions)
  @JoinColumn({ name: 'role_id' })
  role: Roles;

  @ManyToOne(() => Permissions, (permission) => permission.role_permissions)
  @JoinColumn({ name: 'permission_id' })
  permission: Permissions;
}
