import {
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

// editar foto de perfil, nombre, username y biografía
export class UpdateProfileDto {
  @IsOptional()
  @IsString({ message: 'Name must be a string' })
  @MinLength(1, { message: 'Name cannot be empty' })
  @MaxLength(80, { message: 'Name cannot exceed 80 characters' })
  name?: string;

  @IsOptional()
  @IsString({ message: 'Username must be a string' })
  @MinLength(3, { message: 'Username must be at least 3 characters long' })
  @MaxLength(30, { message: 'Username cannot exceed 30 characters' })
  @Matches(/^[a-zA-Z0-9_.]+$/, {
    message: 'Username may only contain letters, numbers, periods, and underscores',
  })
  username?: string;

  @IsOptional()
  @IsString({ message: 'Bio must be a string' })
  @MaxLength(300, { message: 'Bio cannot exceed 300 characters' })
  bio?: string;

  @IsOptional()
  @IsUrl({}, { message: 'Profile picture must be a valid URL' })
  picture?: string;
}
