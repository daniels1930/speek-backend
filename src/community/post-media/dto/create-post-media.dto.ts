import { IsEnum, IsNotEmpty, IsNumberString, IsString } from 'class-validator';
import { PostMediaType } from '../../../entities'; // ajusta esta ruta a donde tengas tu carpeta de entities

// Agregar más fotos/videos a una publicación que ya existe.
// (Al crear el post se pueden mandar directo en el campo "media").
export class CreatePostMediaDto {
  // Quién agrega el archivo (debe ser el autor del post).
  // Sale del token (req.user.id): lo pone el controller. Sin decoradores -> si el cliente lo manda, 400
  declare user_id: string; // "declare": solo el tipo, no crea la propiedad (si no, el ValidationPipe la rechaza aunque no venga)

  @IsNumberString()
  post_id: string;

  @IsString()
  @IsNotEmpty()
  media_url: string;

  @IsEnum(PostMediaType)
  media_type: PostMediaType;
}
