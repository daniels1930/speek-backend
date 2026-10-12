import { IsNumberString } from 'class-validator';

// Darle un permiso a un rol (los ids son bigint -> texto de dígitos)
export class CreateRolePermissionDto {
  @IsNumberString({}, { message: 'role_id must be a numeric id' })
  role_id: string;

  @IsNumberString({}, { message: 'permission_id must be a numeric id' })
  permission_id: string;
}
