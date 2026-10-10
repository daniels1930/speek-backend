import { Allow } from 'class-validator';
import { ProductVehicleType } from '../../../entities/product.entity';

export class CreateProductDto {
@Allow()
name: string;
@Allow()
description?: string; 
@Allow()
price: string; 
@Allow()
photo?: string; 
@Allow()
vehicle_type?: ProductVehicleType; 
@Allow()
category_id?: string; // optional: id of the category the product belongs to
}