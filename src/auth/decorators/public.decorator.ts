import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

// Marca un endpoint como público: JwtAuthGuard lo deja pasar sin token.
// Solo para lo que Jira dice que puede ver un visitante
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
