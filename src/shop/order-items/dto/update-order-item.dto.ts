// An update can only change the quantity or the stored price,
// not which order or which product the item belongs to.

export class UpdateOrderItemDto {
quantity?: number;
price_at_purchase?: string;
}