import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { Public } from '../../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { ProductCategoryService } from './product-category.service';
import { CreateProductCategoryDto } from './dto/create-product-category.dto';
import { UpdateProductCategoryDto } from './dto/update-product-category.dto';
import { ParseBigintPipe } from '../../community/common/parse-bigint.pipe';

// Category routes, all under /product-category.
// Anyone can browse the shop; only the shop admin manages it
@ApiTags('Product categories')
@Controller('product-category')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ProductCategoryController {
  constructor(private readonly categoryService: ProductCategoryService) {}

  
  @Permissions('manage_shop')
  @ApiOperation({ summary: 'Create a product category (shop admin)' })
  @Post()
  create(@Body() dto: CreateProductCategoryDto) {
    return this.categoryService.create(dto);
  }


  @Public()
  @ApiOperation({ summary: 'List product categories' })
  @Get()
  findAll() {
    return this.categoryService.findAll();
  }

  @Public()
  @ApiOperation({ summary: 'Get a product category' })
  @Get(':id')
  findOne(@Param('id', ParseBigintPipe) id: string) {
    return this.categoryService.findOne(id);
  }

  @Permissions('manage_shop')
  @ApiOperation({ summary: 'Update a product category (shop admin)' })
  @Patch(':id')
  update(@Param('id', ParseBigintPipe) id: string, @Body() dto: UpdateProductCategoryDto) {
    return this.categoryService.update(id, dto);
  }

  @Permissions('manage_shop')
  @ApiOperation({ summary: 'Delete a product category (shop admin)' })
  @Delete(':id')
  remove(@Param('id', ParseBigintPipe) id: string) {
    return this.categoryService.remove(id);
  }
}