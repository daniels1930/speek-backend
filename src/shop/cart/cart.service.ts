import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cart } from '../../entities/cart.entity';
import { Product } from '../../entities/product.entity';
import { User } from '../../entities/user.entity';
import { CreateCartDto } from './dto/create-cart.dto';
import { UpdateCartDto } from './dto/update-cart.dto';

// Los ids de usuario son bigint: texto de solo dígitos (ej. '2').
const ID_REGEX = /^[1-9]\d*$/;

// Shopping cart logic.
// Each row of the Cart table is one product inside a user's cart, with its quantity.
@Injectable()
export class CartService {
  constructor(
    @InjectRepository(Cart)
    private readonly cartRepository: Repository<Cart>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  // The quantity must be an integer of 1 or more.
  private validarCantidad(quantity: number) {
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new BadRequestException('Quantity must be an integer greater than or equal to 1');
    }
  }

  // Checks that the id is a valid id (400 otherwise) and that the user exists (404 otherwise).
  private async validarUsuario(userId: string) {
    if (!ID_REGEX.test(userId)) {
      throw new BadRequestException('user_id must be a valid id');
    }
    const user = await this.userRepository.findOneBy({ id: userId });
    if (!user) {
      throw new NotFoundException(`User with id ${userId} not found`);
    }
  }

  // Adds a product to the cart. If that product was already in the person's cart,
  // it does not create another row: it adds the quantity to the existing one
  
  async create(dto: CreateCartDto) {
    if (!dto.user_id || !dto.product_id) {
      throw new BadRequestException('user_id and product_id are required');
    }
    const quantity = dto.quantity ?? 1;
    this.validarCantidad(quantity);
    await this.validarUsuario(dto.user_id);

    // Check that the product exists before adding it (404 otherwise)
    const product = await this.productRepository.findOneBy({ id: dto.product_id });
    if (!product) {
      throw new NotFoundException(`Product with id ${dto.product_id} not found`);
    }

    // Is this product already in this user's cart?
    const existente = await this.cartRepository.findOneBy({
      user_id: dto.user_id,
      product_id: dto.product_id,
    });
    if (existente) {
      existente.quantity += quantity;
      return this.cartRepository.save(existente);
    }

    // New row. The INSERT is written by hand because the entity marks user_id and
    // product_id as read-only (insert: false), so TypeORM would leave them out and the
    // database would reject the row (both columns are NOT NULL).

    const filas = await this.cartRepository.query(
      'INSERT INTO "public"."Cart"("user_id", "product_id", "quantity") VALUES ($1, $2, $3) RETURNING "id"',
      [dto.user_id, product.id, quantity],
    );
    return this.cartRepository.findOne({
      where: { id: filas[0].id },
      relations: { product: true },
    });
  }

  // Returns a user's cart with each product's data and the total.
  // Total = sum of (price × quantity) for every item.
 
  async findByUser(userId: string) {
    if (!ID_REGEX.test(userId)) {
      throw new BadRequestException('user_id must be a valid id');
    }
    const items = await this.cartRepository.find({
      where: { user_id: userId },
      relations: { product: true }, // loads the product's name and price along with each row
      order: { created_at: 'ASC' },
    });
    const total = items.reduce(
      (suma, item) => suma + Number(item.product.price) * item.quantity,
      0,
    );
    return { items, total };
  }

  // Changes the quantity of a cart item (quantity is a normal writable column).
  async update(id: string, dto: UpdateCartDto, currentUser: User) {
    this.validarCantidad(dto.quantity);
    const item = await this.cartRepository.findOneBy({ id });
    if (!item) {
      throw new NotFoundException(`Cart item with id ${id} not found`);
    }
    // only the owner of the cart can change it
    if (item.user_id !== currentUser.id) {
      throw new ForbiddenException('Only the owner can perform this action');
    }
    item.quantity = dto.quantity;
    return this.cartRepository.save(item);
  }

  // Removes an item from the cart.
  async remove(id: string, currentUser: User) {
    const item = await this.cartRepository.findOneBy({ id });
    if (!item) {
      throw new NotFoundException(`Cart item with id ${id} not found`);
    }
    // only the owner of the cart can change it
    if (item.user_id !== currentUser.id) {
      throw new ForbiddenException('Only the owner can perform this action');
    }
    return this.cartRepository.remove(item);
  }
}
