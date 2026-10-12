import { Allow } from 'class-validator';
// Data needed to create a category. The name is unique in the database.
export class CreateProductCategoryDto {
@Allow()
name: string;
}