import { IsNumberString, IsUUID } from 'class-validator';

export class CreateSavedPostDto {
  // Cuando tengan JWT, sale de req.user.id.
  @IsUUID()
  user_id: string;

  @IsNumberString()
  post_id: string;
}
