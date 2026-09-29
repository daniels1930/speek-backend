import { IsOptional, IsString, IsUUID } from 'class-validator';

export class CreatePostDto {
 
  @IsUUID()
  user_id: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  car_id?: string;

  @IsOptional()
  @IsString()
  group_id?: string;
}