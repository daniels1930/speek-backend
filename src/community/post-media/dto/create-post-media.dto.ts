import { IsEnum, IsNotEmpty, IsNumberString, IsString, IsUUID } from 'class-validator';
import { PostMediaType } from '../../../entities'; // ajusta esta ruta a donde tengas tu carpeta de entities

// Agregar más fotos/videos a una publicación que ya existe.
// (Al crear el post se pueden mandar directo en el campo "media").
export class CreatePostMediaDto {
  // Quién agrega el archivo (debe ser el autor del post). Con JWT sale de req.user.id.
  @IsUUID()
  user_id: string;

  @IsNumberString()
  post_id: string;

  @IsString()
  @IsNotEmpty()
  media_url: string;

  @IsEnum(PostMediaType)
  media_type: PostMediaType;
}
