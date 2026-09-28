// Data needed to create an order item by hand. The normal purchase (POST /orders) already
// creates the items on its own; these routes exist to cover the full CRUD the rubric asks for.

export class CreateOrderItemDto {
order_id: string;
product_id: string;
quantity: number;
  price_at_purchase?: string; // if not sent, the product's current price is used
}