import { IsNotEmpty, IsNumberString } from 'class-validator';

export class CreateGroupMemberDto {
    @IsNotEmpty()
    @IsNumberString()
    group_id: string;

  // Sale del token (req.user.id): lo pone el controller. Sin decoradores -> si el cliente lo manda, 400
    declare user_id: string; // "declare": solo el tipo, no crea la propiedad (si no, el ValidationPipe la rechaza aunque no venga)
}