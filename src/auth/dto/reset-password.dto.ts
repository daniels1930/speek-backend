import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

// cambiar la contraseña con el token de recuperación
export class ResetPasswordDto {
  @IsString({ message: 'Token must be a string' })
  @IsNotEmpty({ message: 'Token is required' })
  token: string;

  @IsString({ message: 'Password must be a string' })
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  @MaxLength(72, { message: 'Password cannot exceed 72 characters' })
  newPassword: string;
}
