import { IsNotEmpty, IsNumberString } from 'class-validator';

export class CreateFollowerDto {
  // Quién sigue.
  // Sale del token (req.user.id): lo pone el controller. Sin decoradores -> si el cliente lo manda, 400
    declare follower_user_id: string; // "declare": solo el tipo, no crea la propiedad (si no, el ValidationPipe la rechaza aunque no venga)

    @IsNotEmpty()
    @IsNumberString()
    followed_user_id: string;
}