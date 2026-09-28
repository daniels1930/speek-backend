// Data needed to add a photo to a product's gallery.

export class CreateProductPhotoDto {
  product_id: string; // which product the photo belongs to
  photo_url: string; // address (URL) of the image
}