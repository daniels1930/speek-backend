import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';

export class CreateRoleDto {
  @IsString({ message: 'Role name must be a string' })
  @IsNotEmpty({ message: 'Role name is required' })
  @MaxLength(30, {
    message: 'Role name cannot exceed 30 characters',
  })
  @Matches(/^[a-z_]+$/, {
    message: 'Role may only contain lowercase letters and underscores (e.g. moderator)',
  })
  role_name: string;
}
