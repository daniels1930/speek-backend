import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { Public } from '../../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { ProductPhotosService } from './product-photos.service';
import { CreateProductPhotoDto } from './dto/create-product-photo.dto';
import { UpdateProductPhotoDto } from './dto/update-product-photo.dto';
import { ParseBigintPipe } from '../../community/common/parse-bigint.pipe';

// Gallery routes, all under /product-photos.

// Anyone can browse the shop; only the shop admin manages it
@ApiTags('Product photos')
@Controller('product-photos')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ProductPhotosController {
  constructor(private readonly photosService: ProductPhotosService) {}

  @Permissions('manage_shop')
  @ApiOperation({ summary: 'Add a product photo (shop admin)' })
  @Post()
  create(@Body() dto: CreateProductPhotoDto) {
    return this.photosService.create(dto);
  }

  
  @Public()
  @ApiQuery({ name: 'product_id', required: false, description: 'Only the photos of this product' })
  @ApiOperation({ summary: 'List product photos' })
  @Get()
  findAll(@Query('product_id') productId?: string) {
    return this.photosService.findAll(productId);
  }

  
  @Public()
  @ApiOperation({ summary: 'Get a product photo' })
  @Get(':id')
  findOne(@Param('id', ParseBigintPipe) id: string) {
    return this.photosService.findOne(id);
  }

  
  @Permissions('manage_shop')
  @ApiOperation({ summary: 'Update a product photo (shop admin)' })
  @Patch(':id')
  update(@Param('id', ParseBigintPipe) id: string, @Body() dto: UpdateProductPhotoDto) {
    return this.photosService.update(id, dto);
  }

  
  @Permissions('manage_shop')
  @ApiOperation({ summary: 'Delete a product photo (shop admin)' })
  @Delete(':id')
  remove(@Param('id', ParseBigintPipe) id: string) {
    return this.photosService.remove(id);
  }
}