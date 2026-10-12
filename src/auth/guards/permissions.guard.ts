import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import type { AuthenticatedRequest } from '../interfaces/authenticated-request.interface';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Endpoint público: no hay usuario que revisar
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    // Permisos del método (o de la clase si el método no tiene)
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
    // Sin @Permissions -> basta con estar autenticado
    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    const user = context.switchToHttp().getRequest<AuthenticatedRequest>().user;
    if (!user) {
      throw new UnauthorizedException('User is not authenticated');
    }

    // Debe tener TODOS los permisos pedidos (AND)
    const userPermissions =
      user.role?.role_permissions?.map(
        (rolePermission) => rolePermission.permission.code,
      ) ?? [];
    const hasAll = requiredPermissions.every((permission) =>
      userPermissions.includes(permission),
    );
    if (!hasAll) {
      throw new ForbiddenException(
        'You do not have sufficient permissions for this action',
      );
    }
    return true;
  }
}
