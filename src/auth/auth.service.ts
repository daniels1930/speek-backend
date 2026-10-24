import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'crypto';
import { MoreThan, Repository } from 'typeorm';

import { Car } from '../entities/car.entity';
import { User, UserStatus } from '../entities/user.entity';
import { MailService } from '../mail/mail.service';

import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { JwtPayload } from './interfaces/jwt-payload.interface';
import { SALT_ROUNDS, UserService } from './user/user.service';

// El token de recuperación dura 15 minutos
const RESET_TOKEN_MINUTES = 15;

@Injectable()
export class AuthService {
  constructor(
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly mailService: MailService,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Car)
    private readonly carRepository: Repository<Car>,
  ) {}

  // Arma la respuesta de login/registro: token + datos básicos del usuario.
  // vehicles_count le sirve al frontend para saber si el usuario tiene vehículo o va directo a la comunidad
  private async buildSession(user: User) {
    const permissions =
      user.role?.role_permissions?.map(
        (rolePermission) => rolePermission.permission.code,
      ) ?? [];
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role?.role_name,
      permissions,
      token_version: user.token_version,
    };

    return {
      access_token: this.jwtService.sign(payload),
      token_type: 'Bearer',
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        email: user.email,
        picture: user.picture,
        role: user.role?.role_name,
        permissions,
        vehicles_count: await this.carRepository.count({
          where: { user: { id: user.id } },
        }),
        onboarding: {
          completed: user.has_completed_onboarding,
          has_vehicle: user.has_vehicle,
          next_step: user.has_completed_onboarding
            ? null
            : 'vehicle_question',
        },
      },
    };
  }

  // crear cuenta y quedar con la sesión iniciada
  async register(dto: RegisterDto) {
    const user = await this.userService.register(dto);
    return this.buildSession(user!);
  }

  // iniciar sesión con correo o username
  async login(dto: LoginDto) {
    const user = await this.userService.findForLogin(dto.login);

    // mismo mensaje si no existe o si la contraseña está mal (no se revela qué falló)
    if (
      !user?.password_hash ||
      !(await bcrypt.compare(dto.password, user.password_hash))
    ) {
      throw new UnauthorizedException('Invalid credentials');
    }
    if (user.status === UserStatus.Suspended) {
      throw new ForbiddenException('Your account is suspended');
    }
    if (user.status === UserStatus.Closed) {
      throw new UnauthorizedException('This account has been closed');
    }

    return this.buildSession(user);
  }

  // invalida todos los JWT emitidos antes de este cierre de sesión.
  async logout(user: User) {
    await this.userRepository.increment({ id: user.id }, 'token_version', 1);
    return { message: 'Signed out successfully' };
  }

  // generar el token de recuperación y enviarlo por correo. Se guarda solo su hash
  // (si roban la BD, no sirve) y vence en 15 minutos. La respuesta es la misma exista o no el correo
  async forgotPassword(dto: ForgotPasswordDto) {
    const message =
      'If the email exists, we will send password recovery instructions';
    // status tiene select: false -> se pide a propósito
    const user = await this.userRepository.findOne({
      where: { email: dto.email.toLowerCase() },
      select: { id: true, email: true, status: true },
    });
    if (!user || user.status !== UserStatus.Active) {
      return { message };
    }

    const token = randomBytes(32).toString('hex');
    await this.userRepository.update(user.id, {
      reset_password_token: createHash('sha256').update(token).digest('hex'),
      reset_password_expires: new Date(
        Date.now() + RESET_TOKEN_MINUTES * 60 * 1000,
      ),
    });

    // el link lleva a la página del frontend donde se escribe la nueva contraseña
    const appUrl = (
      this.configService.get<string>('PUBLIC_APP_URL') ?? 'http://localhost:3000'
    ).replace(/\/$/, '');
    await this.mailService.sendPasswordResetEmail(
      user.email,
      `${appUrl}/reset-password?token=${token}`,
    );

    // fuera de producción el token también se devuelve, para poder probar el flujo en Postman
    const isProduction =
      this.configService.get<string>('NODE_ENV') === 'production';
    return isProduction ? { message } : { message, reset_token: token };
  }

  // nueva contraseña con el token
  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.userRepository.findOne({
      where: {
        reset_password_token: createHash('sha256')
          .update(dto.token)
          .digest('hex'),
        reset_password_expires: MoreThan(new Date()),
      },
    });
    if (!user) {
      throw new BadRequestException(
        'The password recovery token is invalid or has expired',
      );
    }

    await this.userRepository.update(user.id, {
      password_hash: await bcrypt.hash(dto.newPassword, SALT_ROUNDS),
      reset_password_token: null, // el token se usa una sola vez
      reset_password_expires: null,
    });
    return { message: 'Password reset successfully. You can now sign in.' };
  }
}
