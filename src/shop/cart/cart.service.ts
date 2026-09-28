import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cart } from '../../entities/cart.entity';
import { Product } from '../../entities/product.entity';
import { CreateCartDto } from './dto/create-cart.dto';
import { UpdateCartDto } from './dto/update-cart.dto';

// Shopping cart logic (SUP-84 and SUP-85).
// Each row of the Cart table is one product inside a user's cart, with its quantity.

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(Cart)
    private readonly cartRepository: Repository<Cart>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
  ) {}

  // The quantity must be an integer of 1 or more. 

  private validarCantidad(quantity: number) {
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new BadRequestException('La cantidad debe ser un número entero mayor o igual a 1');
    }
  }

  // Adds a product to the cart. If that product was already in the person's cart,
  // it does not create another row: it adds the quantity to the existing one
  // (example: 2 filters + 1 filter = 1 row with quantity 3).

  async create(dto: CreateCartDto) {
    if (!dto.user_id || !dto.product_id) {
      throw new BadRequestException('user_id y product_id son obligatorios');
    }
    const quantity = dto.quantity ?? 1;
    this.validarCantidad(quantity);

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

    // If it was not there, a new row is created. The user and product objects are assigned
    // and TypeORM takes care of saving their ids.

    const item = this.cartRepository.create({
      user: { id: dto.user_id },
      product,
      quantity,
    });
    return this.cartRepository.save(item);
  }

  // Returns a user's cart (SUP-85) with each product's data and the total.
  // Total = sum of (price × quantity) for every item.

  async findByUser(userId: string) {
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

  // Changes the quantity of a cart item.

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