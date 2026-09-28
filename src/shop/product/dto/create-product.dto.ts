import { ProductVehicleType } from '../../../entities/product.entity';

export class CreateProductDto {
name: string;
description?: string; 
price: string; 
photo?: string; 
vehicle_type?: ProductVehicleType; 
category_id?: string; // optional: id of the category the product belongs to
}