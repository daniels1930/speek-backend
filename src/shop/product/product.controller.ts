import { Controller, Get, Post, Body, Patch, Param, Delete, Query, UseGuards } from '@nestjs/common';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { Public } from '../../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { ProductService } from './product.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ParseBigintPipe } from '../../community/common/parse-bigint.pipe';


// Anyone can browse the shop; only the shop admin manages it
@Controller('product')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ProductController {
  constructor(private readonly productService: ProductService) {}


  @Permissions('manage_shop')
  @Post()
  create(@Body() createProductDto: CreateProductDto) {
    return this.productService.create(createProductDto);
  }


  @Public()
  @Get()
  findAll(@Query() filtros: Record<string, string>) {
    return this.productService.findAll(filtros);
  }

  // GET /product/:id -> product detail
  // The id is passed as a string (not converted to a number) because it is a bigint in the database.
  @Public()
  @Get(':id')
  findOne(@Param('id', ParseBigintPipe) id: string) {
    return this.productService.findOne(id);
  }


  @Permissions('manage_shop')
  @Patch(':id')
  update(@Param('id', ParseBigintPipe) id: string, @Body() updateProductDto: UpdateProductDto) {
    return this.productService.update(id, updateProductDto);
  }

  @Permissions('manage_shop')
  @Delete(':id')
  remove(@Param('id', ParseBigintPipe) id: string) {
    return this.productService.remove(id);
  }
}