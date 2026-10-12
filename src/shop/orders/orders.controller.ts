import { Controller, Get, Post, Body, Patch, Param, Delete, Req, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { ParseBigintPipe } from '../../community/common/parse-bigint.pipe';

@ApiTags('Orders')
@Controller('orders')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  // buy MY cart (the user comes from the token)
  @ApiOperation({ summary: 'Buy my cart (creates the order)' })
  @Post()
  @Permissions('create_order')
  create(@Body() dto: CreateOrderDto, @Req() req: AuthenticatedRequest) {
    return this.ordersService.create({ ...dto, user_id: req.user!.id });
  }

  // review the cart before sending POST /orders to confirm it.
  @ApiOperation({ summary: 'Review my cart before buying' })
  @Get('checkout-preview')
  @Permissions('create_order')
  preview(@Req() req: AuthenticatedRequest) {
    return this.ordersService.preview(req.user!.id);
  }

  // My orders, newest first (fixed route, before :id)
  @ApiOperation({ summary: 'My orders, newest first' })
  @Get('me')
  @Permissions('read_own_orders')
  findMine(@Req() req: AuthenticatedRequest) {
    return this.ordersService.findByUser(req.user!.id);
  }

  // The buyer or the shop admin
  @ApiOperation({ summary: 'Get an order (buyer or shop admin)' })
  @Get(':id')
  @Permissions('read_own_orders')
  findOne(@Param('id', ParseBigintPipe) id: string, @Req() req: AuthenticatedRequest) {
    return this.ordersService.findOne(id, req.user!);
  }

  // Changing the order status (pending -> completed / cancelled) is for the shop admin
  @ApiOperation({ summary: 'Change the order status (shop admin)' })
  @Patch(':id')
  @Permissions('manage_shop')
  update(@Param('id', ParseBigintPipe) id: string, @Body() dto: UpdateOrderDto) {
    return this.ordersService.update(id, dto);
  }

  @ApiOperation({ summary: 'Delete an order (shop admin)' })
  @Delete(':id')
  @Permissions('manage_shop')
  remove(@Param('id', ParseBigintPipe) id: string) {
    return this.ordersService.remove(id);
  }
}
