import { IsNumberString, IsOptional, IsString } from 'class-validator';

export class CreatePostDto {
  // Autor del post.
  // Sale del token (req.user.id): lo pone el controller. Sin decoradores -> si el cliente lo manda, 400
  declare user_id: string; // "declare": solo el tipo, no crea la propiedad (si no, el ValidationPipe la rechaza aunque no venga)

  @IsOptional()
  @IsString()
  description?: string;

  // vehículo del autor al que se asocia el post (los ids son bigint -> texto de dígitos)
  @IsOptional()
  @IsNumberString()
  car_id?: string;

  // grupo donde se publica (el autor debe ser miembro)
  @IsOptional()
  @IsNumberString()
  group_id?: string;
}
