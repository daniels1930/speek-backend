import { Controller, Get, Post, Body, Patch, Param, Delete, Query, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { Public } from '../../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import { ProductService } from './product.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ParseBigintPipe } from '../../community/common/parse-bigint.pipe';


// Anyone can browse the shop; only the shop admin manages it
@ApiTags('Products')
@Controller('product')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ProductController {
  constructor(private readonly productService: ProductService) {}


  @Permissions('manage_shop')
  @ApiOperation({ summary: 'Create a product (shop admin)' })
  @Post()
  create(@Body() createProductDto: CreateProductDto) {
    return this.productService.create(createProductDto);
  }


  @Public()
  @ApiQuery({ name: 'search', required: false, description: 'Text to search in the product name' })
  @ApiQuery({ name: 'category_id', required: false, description: 'Filter by category' })
  @ApiQuery({ name: 'vehicle_type', required: false, description: 'Filter by vehicle type', enum: ['carro', 'moto'] })
  @ApiQuery({ name: 'sort_by', required: false, description: 'Sort field (default created_at)', enum: ['price', 'name', 'created_at'] })
  @ApiQuery({ name: 'order', required: false, description: 'Sort direction (default ASC)', enum: ['ASC', 'DESC'] })
  @ApiOperation({ summary: 'List products with search, filters and sorting' })
  @Get()
  findAll(@Query() filtros: Record<string, string>) {
    return this.productService.findAll(filtros);
  }

  // GET /product/:id -> product detail
  // The id is passed as a string (not converted to a number) because it is a bigint in the database.
  @Public()
  @ApiOperation({ summary: 'Get a product' })
  @Get(':id')
  findOne(@Param('id', ParseBigintPipe) id: string) {
    return this.productService.findOne(id);
  }


  @Permissions('manage_shop')
  @ApiOperation({ summary: 'Update a product (shop admin)' })
  @Patch(':id')
  update(@Param('id', ParseBigintPipe) id: string, @Body() updateProductDto: UpdateProductDto) {
    return this.productService.update(id, updateProductDto);
  }

  @Permissions('manage_shop')
  @ApiOperation({ summary: 'Delete a product (shop admin)' })
  @Delete(':id')
  remove(@Param('id', ParseBigintPipe) id: string) {
    return this.productService.remove(id);
  }
}