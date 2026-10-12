import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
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
@Controller('product-category')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ProductCategoryController {
  constructor(private readonly categoryService: ProductCategoryService) {}

  
  @Permissions('manage_shop')
  @Post()
  create(@Body() dto: CreateProductCategoryDto) {
    return this.categoryService.create(dto);
  }


  @Public()
  @Get()
  findAll() {
    return this.categoryService.findAll();
  }

  @Public()
  @Get(':id')
  findOne(@Param('id', ParseBigintPipe) id: string) {
    return this.categoryService.findOne(id);
  }

  @Permissions('manage_shop')
  @Patch(':id')
  update(@Param('id', ParseBigintPipe) id: string, @Body() dto: UpdateProductCategoryDto) {
    return this.categoryService.update(id, dto);
  }

  @Permissions('manage_shop')
  @Delete(':id')
  remove(@Param('id', ParseBigintPipe) id: string) {
    return this.categoryService.remove(id);
  }
}