import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { OrderItemsService } from './order-items.service';
import { CreateOrderItemDto } from './dto/create-order-item.dto';
import { UpdateOrderItemDto } from './dto/update-order-item.dto';

// Order item routes, all under /order-items.
@Controller('order-items')
export class OrderItemsController {
  constructor(private readonly itemsService: OrderItemsService) {}


  @Post()
  create(@Body() dto: CreateOrderItemDto) {
    return this.itemsService.create(dto);
  }


  @Get()
  findAll(@Query('order_id') orderId?: string) {
    return this.itemsService.findAll(orderId);
  }


  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.itemsService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateOrderItemDto) {
    return this.itemsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.itemsService.remove(id);
  }
}