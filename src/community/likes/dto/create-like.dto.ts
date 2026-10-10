import { IsNumberString, IsUUID } from 'class-validator';

export class CreateLikeDto {
  @IsNumberString()
  post_id: string;

  // Cuando tengan JWT, sale de req.user.id.
  @IsUUID()
  user_id: string;
}
