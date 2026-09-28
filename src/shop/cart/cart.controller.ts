import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { CartService } from './cart.service';
import { CreateCartDto } from './dto/create-cart.dto';
import { UpdateCartDto } from './dto/update-cart.dto';

// Cart routes, all under /cart.

@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  
  @Post()
  create(@Body() dto: CreateCartDto) {
    return this.cartService.create(dto);
  }


  @Get('user/:userId')
  findByUser(@Param('userId') userId: string) {
    return this.cartService.findByUser(userId);
  }

  
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateCartDto) {
    return this.cartService.update(id, dto);
  }


  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.cartService.remove(id);
  }
}