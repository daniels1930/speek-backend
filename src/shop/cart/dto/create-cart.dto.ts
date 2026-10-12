import { Allow } from 'class-validator';
// Data needed to add a product to the cart.
export class CreateCartDto {
    
  // The user comes from the token (req.user.id): the controller sets it.
  // No decorator -> if the client sends it, the ValidationPipe answers 400.
declare user_id: string; // "declare": solo el tipo, no crea la propiedad (si no, el ValidationPipe la rechaza aunque no venga)
@Allow()
product_id: string;
  @Allow()
  quantity?: number; // if not sent, 1 is assumed
}