import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsOrder, FindOptionsWhere, ILike, Repository } from 'typeorm';
import { Product, ProductVehicleType } from '../../entities/product.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';


@Injectable()
export class ProductService {
  constructor(
    
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
  ) {}

  // Manual validation of the incoming data.
  // esCreacion = true: name and price are required.
  // esCreacion = false (update): only the fields present in the request are checked.
  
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

  // Creates a product. create() only builds the object in memory; save() inserts it in the database.

  create(createProductDto: CreateProductDto) {
    this.validar(createProductDto, true);
    const product = this.productRepository.create(createProductDto);
    return this.productRepository.save(product);
  }

  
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

  // Product detail: includes its category and its photo gallery.
  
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
  // fields, so anything not sent is kept. 

  async update(id: string, updateProductDto: UpdateProductDto) {
    this.validar(updateProductDto, false);
    const product = await this.productRepository.preload({
      id,
      ...updateProductDto,
    });
    if (!product) {
      throw new NotFoundException(`No existe un producto con id ${id}`);
    }
    return this.productRepository.save(product);
  }

  // Deletes a product. Reuses findOne to check first that it exists (404 otherwise).
  
  async remove(id: string) {
    const product = await this.findOne(id);
    return this.productRepository.remove(product);
  }
}