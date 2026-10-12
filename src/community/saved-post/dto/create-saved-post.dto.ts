import { IsNumberString } from 'class-validator';

export class CreateSavedPostDto {
  // Sale del token (req.user.id): lo pone el controller. Sin decoradores -> si el cliente lo manda, 400
  declare user_id: string; // "declare": solo el tipo, no crea la propiedad (si no, el ValidationPipe la rechaza aunque no venga)

  @IsNumberString()
  post_id: string;
}
