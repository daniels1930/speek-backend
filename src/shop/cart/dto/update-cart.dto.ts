// When modifying a cart item (SUP-85) only the quantity can change,
// not the user or the product. That is why PartialType is not used.

export class UpdateCartDto {
quantity: number;
}