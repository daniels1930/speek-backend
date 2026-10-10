import { SetMetadata } from '@nestjs/common';

export const PERMISSIONS_KEY = 'permissions';

// Permisos que exige un endpoint (todos, condición AND). Ej: @Permissions('create_post')
// Los nombres son los "code" de la tabla Permissions (db/scripts/inserts.sql)
export const Permissions = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
