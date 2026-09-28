import { ProductVehicleType } from '../../../entities/product.entity';

export class CreateProductDto {
name: string;
description?: string; 
price: string; 
photo?: string; 
vehicle_type?: ProductVehicleType; 
}