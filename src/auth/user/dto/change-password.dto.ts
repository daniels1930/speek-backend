import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

// contraseña actual + nueva + confirmación
export class ChangePasswordDto {
  @IsString({ message: 'Current password must be a string' })
  @IsNotEmpty({ message: 'Current password is required' })
  currentPassword: string;

  @IsString({ message: 'New password must be a string' })
  @MinLength(8, {
    message: 'New password must be at least 8 characters long',
  })
  @MaxLength(72, {
    message: 'New password cannot exceed 72 characters',
  })
  newPassword: string;

  @IsString({ message: 'Password confirmation must be a string' })
  @IsNotEmpty({ message: 'You must confirm the new password' })
  confirmPassword: string;
}
