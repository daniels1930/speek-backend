import { IsInt, IsNotEmpty, IsPositive, IsUrl } from 'class-validator';

export class CreateCarPhotoDto {
  @IsInt({ message: 'The vehicle id must be an integer' })
  @IsPositive({ message: 'The vehicle id must be a positive number' })
  carId: number;

  @IsUrl({ require_tld: false }, { message: 'The photo must be a valid URL' })
  @IsNotEmpty({ message: 'The photo URL is required' })
  photo_url: string;
}
