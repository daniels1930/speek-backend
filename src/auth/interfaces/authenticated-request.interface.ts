import { Request } from 'express';

import { User } from '../../entities/user.entity';

// req.user lo llena AuthGuard('jwt') con lo que devuelve JwtStrategy.validate()
// (el usuario con su rol y permisos). En otros archivos se importa con "import type"
export interface AuthenticatedRequest extends Request {
  user?: User;
}
