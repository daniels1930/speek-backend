import { IsEmail } from 'class-validator';

// pedir la recuperación de contraseña
export class ForgotPasswordDto {
  @IsEmail({}, { message: 'Email is not valid' })
  email: string;
}
