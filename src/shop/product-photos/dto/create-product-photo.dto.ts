import { Allow } from 'class-validator';
// Data needed to add a photo to a product's gallery.

export class CreateProductPhotoDto {
  @Allow()
  product_id: string; // which product the photo belongs to
  @Allow()
  photo_url: string; // address (URL) of the image
}