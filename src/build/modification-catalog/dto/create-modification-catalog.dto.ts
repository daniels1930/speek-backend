import {
  IsIn,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

// Categorías del Build definidas en la propuesta y en el Jira (SUP-47), en inglés porque la página es en inglés
export const MODIFICATION_CATEGORIES = [
  'Wheels',
  'Tires',
  'Suspension',
  'Exhaust',
  'Engine',
  'Performance',
  'Exterior',
  'Interior',
  'Electronics',
  'Other',
];

export class CreateModificationCatalogDto {
  @IsString({ message: 'The code must be a string' })
  @IsNotEmpty({ message: 'The code is required' })
  @Matches(/^[A-Z0-9_]+$/, {
    message:
      'The code can only contain uppercase letters, numbers and underscores (e.g. WHEELS_18)',
  })
  code: string;

  @IsString({ message: 'The name must be a string' })
  @IsNotEmpty({ message: 'The name is required' })
  @MaxLength(100, { message: 'The name cannot exceed 100 characters' })
  name: string;

  @IsIn(MODIFICATION_CATEGORIES, {
    message: `The category must be one of: ${MODIFICATION_CATEGORIES.join(', ')}`,
  })
  category: string;
}
