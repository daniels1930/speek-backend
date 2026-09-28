import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProductPhotos } from '../../entities/productphotos.entity';
import { Product } from '../../entities/product.entity';
import { CreateProductPhotoDto } from './dto/create-product-photo.dto';
import { UpdateProductPhotoDto } from './dto/update-product-photo.dto';

// Logic for each product's photo gallery (part of the product detail, SUP-82).
@Injectable()
export class ProductPhotosService {
  constructor(
    @InjectRepository(ProductPhotos)
    private readonly photosRepository: Repository<ProductPhotos>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
  ) {}

  // The URL cannot be empty.
  private validarUrl(url: string) {
    if (typeof url !== 'string' || url.trim() === '') {
      throw new BadRequestException('photo_url es obligatorio');
    }
  }

  // Adds a photo to a product. First checks that the product exists (404 otherwise).
  // The INSERT is written by hand because the entity marks product_id as read-only
  // (insert: false), so TypeORM would leave it out and the database would reject the row
  // (the column is NOT NULL).
  
  async create(dto: CreateProductPhotoDto) {
    if (!dto.product_id) {
      throw new BadRequestException('product_id es obligatorio');
    }
    this.validarUrl(dto.photo_url);
    const product = await this.productRepository.findOneBy({ id: dto.product_id });
    if (!product) {
      throw new NotFoundException(`No existe un producto con id ${dto.product_id}`);
    }
    const filas = await this.photosRepository.query(
      'INSERT INTO "public"."ProductPhotos"("product_id", "photo_url") VALUES ($1, $2) RETURNING "id"',
      [product.id, dto.photo_url.trim()],
    );
    // Reload so the response shows what is really stored in the database.
    return this.findOne(filas[0].id);
  }

  // Lists photos. With productId it returns only that product's photos; without it, all of them.
  findAll(productId?: string) {
    return this.photosRepository.find({
      where: productId ? { product_id: productId } : {},
      order: { id: 'ASC' },
    });
  }

  // Finds a photo by id; responds 404 if it does not exist.
  async findOne(id: string) {
    const photo = await this.photosRepository.findOneBy({ id });
    if (!photo) {
      throw new NotFoundException(`No existe una foto con id ${id}`);
    }
    return photo;
  }

  // Changes the URL of an existing photo (photo_url is a normal writable column).
  async update(id: string, dto: UpdateProductPhotoDto) {
    const photo = await this.findOne(id);
    if (dto.photo_url !== undefined) {
      this.validarUrl(dto.photo_url);
      photo.photo_url = dto.photo_url.trim();
    }
    return this.photosRepository.save(photo);
  }

  // Removes a photo from the gallery.
  async remove(id: string) {
    const photo = await this.findOne(id);
    return this.photosRepository.remove(photo);
  }
}