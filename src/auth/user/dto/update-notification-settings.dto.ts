import { IsBoolean, IsOptional } from 'class-validator';

// activar o desactivar cada tipo de notificación
export class UpdateNotificationSettingsDto {
  @IsOptional()
  @IsBoolean({ message: 'notify_questions must be true or false' })
  notify_questions?: boolean;

  @IsOptional()
  @IsBoolean({ message: 'notify_follows must be true or false' })
  notify_follows?: boolean;

  @IsOptional()
  @IsBoolean({ message: 'notify_comments must be true or false' })
  notify_comments?: boolean;

  @IsOptional()
  @IsBoolean({ message: 'notify_likes must be true or false' })
  notify_likes?: boolean;
}
