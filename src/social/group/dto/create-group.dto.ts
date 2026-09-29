import { IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateGroupDto {
    @IsNotEmpty()
    @IsString()
    name: string;

    @IsOptional()
    @IsString()
    description?: string;

  // Quién crea el grupo. Se valida que exista como usuario real.
    @IsNotEmpty()
    @IsUUID()
    creator_id: string;

    @IsOptional()
    @IsString()
    photo?: string;

    @IsOptional()
    @IsString()
    related_brand?: string;
}