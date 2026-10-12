import { IsNotEmpty, IsNumberString, IsOptional, IsString } from 'class-validator';

export class CreateCommentDto {
  // Los ids son bigint -> texto de solo dígitos
  @IsNumberString()
  post_id: string;

  // Autor del comentario.
  // Sale del token (req.user.id): lo pone el controller. Sin decoradores -> si el cliente lo manda, 400
  declare user_id: string; // "declare": solo el tipo, no crea la propiedad (si no, el ValidationPipe la rechaza aunque no venga)

  // si viene, el comentario es una respuesta a otro del mismo post
  @IsOptional()
  @IsNumberString()
  parent_comment_id?: string;

  @IsString()
  @IsNotEmpty()
  content: string;
}
