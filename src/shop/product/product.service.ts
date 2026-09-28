import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsOrder, FindOptionsWhere, ILike, Repository } from 'typeorm';
import { Product, ProductVehicleType } from '../../entities/product.entity';
import { ProductCategory } from '../../entities/productcategory.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

// The service holds the business logic for products.
// The controller only receives the request and delegates here.
@Injectable()
export class ProductService {
  constructor(
    // TypeORM repository: provides ready-made methods (find, save, remove...) without writing SQL.
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    // Needed to check that a category exists before linking a product to it.
    @InjectRepository(ProductCategory)
    private readonly categoryRepository: Repository<ProductCategory>,
  ) {}

  // Manual validation of the incoming data.
  // esCreacion = true: name and price are required.
  // esCreacion = false (update): only the fields present in the request are checked.
  // Throws BadRequestException (HTTP 400) so the client gets a clear error
  // instead of invalid data being saved.
  private validar(dto: Partial<CreateProductDto>, esCreacion: boolean) {
    if (esCreacion || dto.name !== undefined) {
      if (typeof dto.name !== 'string' || dto.name.trim() === '') {
        throw new BadRequestException('El nombre es obligatorio');
      }
    }
    if (esCreacion || dto.price !== undefined) {
      if (
        dto.price === undefined ||
        dto.price === null ||
        `${dto.price}`.trim() === '' ||
        isNaN(Number(dto.price)) ||
        Number(dto.price) < 0
      ) {
        throw new BadRequestException('El precio debe ser un número mayor o igual a 0');
      }
    }
    // Object.values(enum) returns the allowed values ('carro', 'moto')
    if (dto.vehicle_type !== undefined && !Object.values(ProductVehicleType).includes(dto.vehicle_type)) {
      throw new BadRequestException("vehicle_type debe ser 'carro' o 'moto'");
    }
  }

  // Looks up a category by id and returns it; throws 404 if it does not exist.
  private async buscarCategoria(categoryId: string) {
    const category = await this.categoryRepository.findOneBy({ id: categoryId });
    if (!category) {
      throw new NotFoundException(`No existe una categoría con id ${categoryId}`);
    }
    return category;
  }

  // Writes category_id directly with SQL. The entity marks that column as read-only
  // (insert: false, update: false), so TypeORM ignores it when saving the relation.
  private asignarCategoria(productId: string, categoryId: string) {
    return this.productRepository.query(
      'UPDATE "public"."Product" SET "category_id" = $1 WHERE "id" = $2',
      [categoryId, productId],
    );
  }

  // Creates a product and, if category_id was sent, links it after saving.
  // The category is looked up first so a wrong id fails with 404 before anything is saved.
  // create() only builds the object in memory; save() inserts it in the database.
  async create(createProductDto: CreateProductDto) {
    this.validar(createProductDto, true);
    const { category_id, ...datos } = createProductDto;
    const category = category_id ? await this.buscarCategoria(category_id) : null;
    const saved = await this.productRepository.save(this.productRepository.create(datos));
    if (category) {
      await this.asignarCategoria(saved.id, category.id);
    }
    // Reload so the response shows what is really stored in the database.
    return this.findOne(saved.id);
  }

  // Lists products (SUP-78) with search by name (SUP-79), filters by category and vehicle
  // type (SUP-80) and sorting (SUP-81). Every parameter is optional:
  // with none of them it returns all products.
  // Example: ?search=filtro&category_id=2&sort_by=price&order=desc
  findAll(filtros: Record<string, string> = {}) {
    const where: FindOptionsWhere<Product> = {};

    // ILike is case-insensitive; the % wildcards allow the text to appear anywhere in the name
    if (filtros.search && filtros.search.trim() !== '') {
      where.name = ILike(`%${filtros.search.trim()}%`);
    }
    if (filtros.category_id) {
      where.category_id = filtros.category_id;
    }
    if (filtros.vehicle_type) {
      if (!Object.values(ProductVehicleType).includes(filtros.vehicle_type as ProductVehicleType)) {
        throw new BadRequestException("vehicle_type debe ser 'carro' o 'moto'");
      }
      where.vehicle_type = filtros.vehicle_type as ProductVehicleType;
    }

    // Whitelist of fields that can be used for sorting: prevents the client from
    // sending an arbitrary column name. Defaults to creation date.
    const camposOrden = ['price', 'name', 'created_at'];
    const campo = camposOrden.includes(filtros.sort_by) ? filtros.sort_by : 'created_at';
    const direccion = filtros.order?.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    return this.productRepository.find({
      where,
      relations: { category: true }, // also loads the category data of each product
      order: { [campo]: direccion } as FindOptionsOrder<Product>,
    });
  }

  // Product detail (SUP-82): includes its category and its photo gallery.
  // If it does not exist, throws NotFoundException (HTTP 404).
  // The id is a string because the entity declares it as bigint, which JavaScript cannot
  // handle precisely as a number.
  async findOne(id: string) {
    const product = await this.productRepository.findOne({
      where: { id },
      relations: { category: true, photos: true },
    });
    if (!product) {
      throw new NotFoundException(`No existe un producto con id ${id}`);
    }
    return product;
  }

  // Updates a product. preload() looks the product up by id and merges it with the new
  // fields, so anything not sent is kept. If the id does not exist it returns undefined.
  // A new category_id, if sent, replaces the current one.
  async update(id: string, updateProductDto: UpdateProductDto) {
    this.validar(updateProductDto, false);
    const { category_id, ...datos } = updateProductDto;
    const category = category_id ? await this.buscarCategoria(category_id) : null;
    const product = await this.productRepository.preload({ id, ...datos });
    if (!product) {
      throw new NotFoundException(`No existe un producto con id ${id}`);
    }
    await this.productRepository.save(product);
    if (category) {
      await this.asignarCategoria(id, category.id);
    }
    return this.findOne(id);
  }

  // Deletes a product. Reuses findOne to check first that it exists (404 otherwise).
  async remove(id: string) {
    const product = await this.findOne(id);
    return this.productRepository.remove(product);
  }
}