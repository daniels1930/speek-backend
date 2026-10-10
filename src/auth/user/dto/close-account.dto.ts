import { Equals, IsNotEmpty, IsString } from 'class-validator';

// el usuario confirma con su contraseña y con confirm: true (el frontend avisa antes)
export class CloseAccountDto {
  @IsString({ message: 'Password must be a string' })
  @IsNotEmpty({ message: 'Password is required' })
  password: string;

  @Equals(true, {
    message: 'You must confirm that you want to close your account (confirm: true)',
  })
  confirm: boolean;
}
