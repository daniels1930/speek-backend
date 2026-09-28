import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cart } from '../../entities/cart.entity';
import { Product } from '../../entities/product.entity';
import { User } from '../../entities/user.entity';
import { CreateCartDto } from './dto/create-cart.dto';
import { UpdateCartDto } from './dto/update-cart.dto';

// Format of a uuid; user ids are uuid in the database.
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Shopping cart logic (SUP-84 and SUP-85).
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
      throw new BadRequestException('La cantidad debe ser un número entero mayor o igual a 1');
    }
  }

  // Checks that the id has uuid format (400 otherwise) and that the user exists (404 otherwise).
  private async validarUsuario(userId: string) {
    if (!UUID_REGEX.test(userId)) {
      throw new BadRequestException('user_id debe ser un uuid válido');
    }
    const user = await this.userRepository.findOneBy({ id: userId });
    if (!user) {
      throw new NotFoundException(`No existe un usuario con id ${userId}`);
    }
  }

  // Adds a product to the cart. If that product was already in the person's cart,
  // it does not create another row: it adds the quantity to the existing one
  
  async create(dto: CreateCartDto) {
    if (!dto.user_id || !dto.product_id) {
      throw new BadRequestException('user_id y product_id son obligatorios');
    }
    const quantity = dto.quantity ?? 1;
    this.validarCantidad(quantity);
    await this.validarUsuario(dto.user_id);

    // Check that the product exists before adding it (404 otherwise)
    const product = await this.productRepository.findOneBy({ id: dto.product_id });
    if (!product) {
      throw new NotFoundException(`No existe un producto con id ${dto.product_id}`);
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

  // Returns a user's cart (SUP-85) with each product's data and the total.
  // Total = sum of (price × quantity) for every item.
 
  async findByUser(userId: string) {
    if (!UUID_REGEX.test(userId)) {
      throw new BadRequestException('user_id debe ser un uuid válido');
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
  async update(id: string, dto: UpdateCartDto) {
    this.validarCantidad(dto.quantity);
    const item = await this.cartRepository.findOneBy({ id });
    if (!item) {
      throw new NotFoundException(`No existe un ítem de carrito con id ${id}`);
    }
    item.quantity = dto.quantity;
    return this.cartRepository.save(item);
  }

  // Removes an item from the cart.
  async remove(id: string) {
    const item = await this.cartRepository.findOneBy({ id });
    if (!item) {
      throw new NotFoundException(`No existe un ítem de carrito con id ${id}`);
    }
    return this.cartRepository.remove(item);
  }
}