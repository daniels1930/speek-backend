import { IsNotEmpty, IsNumberString, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateNotificationDto {
    @IsNotEmpty()
    @IsUUID()
    user_id: string;

    @IsNotEmpty()
    @IsString()
    type: string;

    @IsOptional()
    @IsString()
    reference_type?: string;

    @IsOptional()
    @IsNumberString()
    reference_id?: string;

    @IsNotEmpty()
    @IsString()
    message: string;
}