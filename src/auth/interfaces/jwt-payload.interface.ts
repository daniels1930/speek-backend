// Lo que va dentro del token (S7: el payload NO va cifrado, por eso no lleva datos sensibles)
export interface JwtPayload {
  sub: string; // id del usuario (bigint -> TypeORM lo maneja como string)
  email: string;
  role: string;
  permissions: string[];
  token_version: number;
  iat?: number;
  exp?: number;
}
