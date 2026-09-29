import { IsNotEmpty, IsNumberString, IsUUID } from 'class-validator';

export class CreateGroupMemberDto {
    @IsNotEmpty()
    @IsNumberString()
    group_id: string;

    @IsNotEmpty()
    @IsUUID()
    user_id: string;
}