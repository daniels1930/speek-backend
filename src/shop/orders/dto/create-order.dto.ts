// To checkout (SUP-86) we only need to know whose cart it is.
// As in cart, user_id comes in the body until JWT login is ready.

export class CreateOrderDto {
user_id: string;
}