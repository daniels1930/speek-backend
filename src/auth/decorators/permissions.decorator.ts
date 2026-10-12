import { applyDecorators, SetMetadata } from '@nestjs/common';
import { ApiBearerAuth, ApiForbiddenResponse, ApiUnauthorizedResponse } from '@nestjs/swagger';

export const PERMISSIONS_KEY = 'permissions';

// Permisos que exige un endpoint (todos, condición AND). Ej: @Permissions('create_post')
// Los nombres son los "code" de la tabla Permissions (db/scripts/inserts.sql)
// En Swagger también lo marca con token y las respuestas 401/403
export const Permissions = (...permissions: string[]) =>
  applyDecorators(
    SetMetadata(PERMISSIONS_KEY, permissions),
    ApiBearerAuth(),
    ApiUnauthorizedResponse({ description: 'Missing or invalid token' }),
    ApiForbiddenResponse({ description: `Requires permission: ${permissions.join(', ')}` }),
  );
