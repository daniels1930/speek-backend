import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { UserStatus } from '../../entities/user.entity';
import { JwtPayload } from '../interfaces/jwt-payload.interface';
import { UserService } from '../user/user.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private readonly userService: UserService,
  ) {
    const secret = configService.get<string>('JWT_SECRET');
    // sin secreto el servidor no arranca (S7: nunca firmar con una clave vacía)
    if (!secret) {
      throw new Error('The JWT_SECRET environment variable is not configured');
    }
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(), // header Authorization: Bearer <token>
      ignoreExpiration: false, // token vencido -> 401
      secretOrKey: secret,
    });
  }

  // Lo que devuelve queda en req.user: el usuario con su rol y permisos (relaciones cargadas,
  // si no PermissionsGuard no tiene qué leer). Se consulta cada vez para que una suspensión
  // o un cambio de rol apliquen de inmediato, aunque el token sea viejo
  async validate(payload: JwtPayload) {
    const user = await this.userService.findForAuth(payload.sub);
    if (!user || user.status === UserStatus.Closed) {
      throw new UnauthorizedException(
        'The token does not belong to an active user',
      );
    }
    if (user.status === UserStatus.Suspended) {
      throw new ForbiddenException('Your account is suspended');
    }
    if (payload.token_version !== user.token_version) {
      throw new UnauthorizedException('This session is no longer active');
    }
    return user;
  }
}
