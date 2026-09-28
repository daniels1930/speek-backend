// Data needed to add a product to the cart (SUP-84).
export class CreateCartDto {
    
  // For now the user comes in the request body. Once JWT login is ready, this value
  // should come from the token instead of the body (a change only in the controller).

user_id: string;
product_id: string;
  quantity?: number; // if not sent, 1 is assumed
}