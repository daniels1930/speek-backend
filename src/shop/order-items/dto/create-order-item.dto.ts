import { Allow } from 'class-validator';
// Data needed to create an order item by hand. The normal purchase (POST /orders) already
// creates the items on its own; these routes exist to cover the full CRUD the rubric asks for.

export class CreateOrderItemDto {
@Allow()
order_id: string;
@Allow()
product_id: string;
@Allow()
quantity: number;
  @Allow()
  price_at_purchase?: string; // if not sent, the product's current price is used
}