import { IsNotEmpty, IsUUID } from 'class-validator';

export class CreateFollowerDto {
    @IsNotEmpty()
    @IsUUID()
    follower_user_id: string;

    @IsNotEmpty()
    @IsUUID()
    followed_user_id: string;
}