import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateGroupDto {
    @IsNotEmpty()
    @IsString()
    name: string;

    @IsOptional()
    @IsString()
    description?: string;

  // Quién crea el grupo.
  // Sale del token (req.user.id): lo pone el controller. Sin decoradores -> si el cliente lo manda, 400
    declare creator_id: string; // "declare": solo el tipo, no crea la propiedad (si no, el ValidationPipe la rechaza aunque no venga)

    @IsOptional()
    @IsString()
    photo?: string;

    @IsOptional()
    @IsString()
    related_brand?: string;
}