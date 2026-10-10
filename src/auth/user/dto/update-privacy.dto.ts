import { IsBoolean, IsOptional } from 'class-validator';

// qué pueden ver otros usuarios en mi perfil
export class UpdatePrivacyDto {
  @IsOptional()
  @IsBoolean({ message: 'show_email must be true or false' })
  show_email?: boolean;

  @IsOptional()
  @IsBoolean({ message: 'show_vehicles must be true or false' })
  show_vehicles?: boolean;

  @IsOptional()
  @IsBoolean({ message: 'show_posts must be true or false' })
  show_posts?: boolean;

  @IsOptional()
  @IsBoolean({ message: 'show_groups must be true or false' })
  show_groups?: boolean;
}
