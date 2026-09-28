// An update can only change the URL, not which product the photo belongs to.
// That is why PartialType(CreateProductPhotoDto) is not used.

export class UpdateProductPhotoDto {
photo_url?: string;
}