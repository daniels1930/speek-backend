import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProductCategory } from '../../entities/productcategory.entity';
import { CreateProductCategoryDto } from './dto/create-product-category.dto';
import { UpdateProductCategoryDto } from './dto/update-product-category.dto';

// Logic for product categories; it is the basis for filtering the Shop.

@Injectable()
export class ProductCategoryService {
  constructor(
    @InjectRepository(ProductCategory)
    private readonly categoryRepository: Repository<ProductCategory>,
  ) {}

  // Checks that the name is not empty and that no other category already uses it.
  // ConflictException responds with HTTP 409 ("clashes with something that already exists").

  private async validarNombre(name: string) {
    if (typeof name !== 'string' || name.trim() === '') {
      throw new BadRequestException('Name is required');
    }
    const existente = await this.categoryRepository.findOneBy({ name: name.trim() });
    if (existente) {
      throw new ConflictException(`A category named '${name.trim()}' already exists`);
    }
  }

  // Creates a category (trim() removes extra spaces at the start and end).

  async create(dto: CreateProductCategoryDto) {
    await this.validarNombre(dto.name);
    const category = this.categoryRepository.create({ name: dto.name.trim() });
    return this.categoryRepository.save(category);
  }

  // Lists all categories sorted alphabetically.

  findAll() {
    return this.categoryRepository.find({ order: { name: 'ASC' } });
  }

  // Finds a category by id; responds 404 if it does not exist.

  async findOne(id: string) {
    const category = await this.categoryRepository.findOneBy({ id });
    if (!category) {
      throw new NotFoundException(`Category with id ${id} not found`);
    }
    return category;
  }

  // Renames a category (only if a new name was sent).

  async update(id: string, dto: UpdateProductCategoryDto) {
    const category = await this.findOne(id);
    if (dto.name !== undefined) {
      await this.validarNombre(dto.name);
      category.name = dto.name.trim();
    }
    return this.categoryRepository.save(category);
  }

  // Deletes a category, but only if it has no products. Without this check the database
  // would throw a foreign key error (products pointing to a category that no longer exists).
  
  async remove(id: string) {
    const category = await this.categoryRepository.findOne({
      where: { id },
      relations: { products: true },
    });
    if (!category) {
      throw new NotFoundException(`Category with id ${id} not found`);
    }
    if (category.products.length > 0) {
      throw new BadRequestException('A category with products cannot be deleted');
    }
    return this.categoryRepository.remove(category);
  }
}
