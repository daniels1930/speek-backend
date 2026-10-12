import { IsBoolean } from 'class-validator';

// respuesta a la pregunta inicial sobre tener vehículo.
export class CompleteOnboardingDto {
  @IsBoolean({ message: 'has_vehicle must be true or false' })
  has_vehicle: boolean;
}
