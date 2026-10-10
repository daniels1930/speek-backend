import { Allow } from 'class-validator';
// When modifying a cart item only the quantity can change,
// not the user or the product. That is why PartialType is not used.

export class UpdateCartDto {
@Allow()
quantity: number;
}