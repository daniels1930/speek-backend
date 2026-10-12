import { Controller, Post, Body, Patch, Param, Delete, Get, Req, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';
import { CartService } from './cart.service';
import { CreateCartDto } from './dto/create-cart.dto';
import { UpdateCartDto } from './dto/update-cart.dto';
import { ParseBigintPipe } from '../../community/common/parse-bigint.pipe';

// The cart belongs to the logged user: the user always comes from the token
@ApiTags('Cart')
@Controller('cart')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Permissions('manage_cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @ApiOperation({ summary: 'Add a product to my cart' })
  @Post()
  create(@Body() dto: CreateCartDto, @Req() req: AuthenticatedRequest) {
    return this.cartService.create({ ...dto, user_id: req.user!.id });
  }

  // My cart with the total
  @ApiOperation({ summary: 'My cart with the total' })
  @Get('me')
  findMine(@Req() req: AuthenticatedRequest) {
    return this.cartService.findByUser(req.user!.id);
  }

  @ApiOperation({ summary: 'Change the quantity of a cart item' })
  @Patch(':id')
  update(@Param('id', ParseBigintPipe) id: string, @Body() dto: UpdateCartDto, @Req() req: AuthenticatedRequest) {
    return this.cartService.update(id, dto, req.user!);
  }

  @ApiOperation({ summary: 'Remove an item from my cart' })
  @Delete(':id')
  remove(@Param('id', ParseBigintPipe) id: string, @Req() req: AuthenticatedRequest) {
    return this.cartService.remove(id, req.user!);
  }
}
