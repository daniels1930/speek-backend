import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

// nuevo correo (formato válido) + contraseña para confirmar que es el dueño
export class ChangeEmailDto {
  @IsEmail({}, { message: 'Email is not valid' })
  email: string;

  @IsString({ message: 'Password must be a string' })
  @IsNotEmpty({ message: 'Password is required' })
  password: string;
}
