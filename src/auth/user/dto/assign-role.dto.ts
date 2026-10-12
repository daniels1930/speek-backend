import { IsNotEmpty, IsString } from 'class-validator';

// asignar un rol (ej. admin) a otro usuario
export class AssignRoleDto {
  @IsString({ message: 'Role must be a string' })
  @IsNotEmpty({ message: 'Role is required' })
  role: string;
}
