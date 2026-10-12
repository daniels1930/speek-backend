import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { Public } from '../../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { OrderItemsService } from './order-items.service';
import { CreateOrderItemDto } from './dto/create-order-item.dto';
import { UpdateOrderItemDto } from './dto/update-order-item.dto';
import { ParseBigintPipe } from '../../community/common/parse-bigint.pipe';

// Order item routes, all under /order-items.
// Only the shop admin manages order items
@ApiTags('Order items')
@Controller('order-items')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Permissions('manage_shop')
export class OrderItemsController {
  constructor(private readonly itemsService: OrderItemsService) {}


  @ApiOperation({ summary: 'Create an order item (shop admin)' })
  @Post()
  create(@Body() dto: CreateOrderItemDto) {
    return this.itemsService.create(dto);
  }


  @ApiQuery({ name: 'order_id', required: false, description: 'Only the items of this order' })
  @ApiOperation({ summary: 'List order items (shop admin)' })
  @Get()
  findAll(@Query('order_id') orderId?: string) {
    return this.itemsService.findAll(orderId);
  }


  @ApiOperation({ summary: 'Get an order item (shop admin)' })
  @Get(':id')
  findOne(@Param('id', ParseBigintPipe) id: string) {
    return this.itemsService.findOne(id);
  }

  @ApiOperation({ summary: 'Update an order item (shop admin)' })
  @Patch(':id')
  update(@Param('id', ParseBigintPipe) id: string, @Body() dto: UpdateOrderItemDto) {
    return this.itemsService.update(id, dto);
  }

  @ApiOperation({ summary: 'Delete an order item (shop admin)' })
  @Delete(':id')
  remove(@Param('id', ParseBigintPipe) id: string) {
    return this.itemsService.remove(id);
  }
}