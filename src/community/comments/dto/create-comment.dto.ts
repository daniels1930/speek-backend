import { IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateCommentDto {
  @IsString()
  post_id: string;

  @IsUUID()
  user_id: string;

  @IsOptional()
  @IsString()
  parent_comment_id?: string;

  @IsString()
  content: string;
}