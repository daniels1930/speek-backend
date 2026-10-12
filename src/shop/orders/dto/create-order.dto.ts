// To checkout we only need to know whose cart it is.
// As in cart, user_id comes from the token (req.user.id): the controller sets it.

export class CreateOrderDto {
declare user_id: string; // "declare": solo el tipo, no crea la propiedad (si no, el ValidationPipe la rechaza aunque no venga)
}