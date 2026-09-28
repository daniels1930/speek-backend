import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ProductPhotosService } from './product-photos.service';
import { CreateProductPhotoDto } from './dto/create-product-photo.dto';
import { UpdateProductPhotoDto } from './dto/update-product-photo.dto';

// Gallery routes, all under /product-photos.

@Controller('product-photos')
export class ProductPhotosController {
  constructor(private readonly photosService: ProductPhotosService) {}

  @Post()
  create(@Body() dto: CreateProductPhotoDto) {
    return this.photosService.create(dto);
  }

  
  @Get()
  findAll(@Query('product_id') productId?: string) {
    return this.photosService.findAll(productId);
  }

  
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.photosService.findOne(id);
  }

  
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateProductPhotoDto) {
    return this.photosService.update(id, dto);
  }

  
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.photosService.remove(id);
  }
}