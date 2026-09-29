import { IsNotEmpty, IsUUID } from 'class-validator';

export class CreateGarageDto {
  @IsUUID('all', { message: 'The user id must be a valid UUID' })
  @IsNotEmpty({
    message: 'The id of the garage owner is required',
  })
  userId: string;
}
