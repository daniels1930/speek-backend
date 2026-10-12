import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  DefaultValuePipe,
  ParseEnumPipe,
  ParseIntPipe,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

import { Permissions } from '../../auth/decorators/permissions.decorator';
import { Public } from '../../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';
import { CarType } from '../../entities/car.entity';

import { CarService } from './car.service';
import { CreateCarDto } from './dto/create-car.dto';
import { UpdateCarDto } from './dto/update-car.dto';

// Guards en toda la clase. Leer es público (cualquiera ve el perfil de un vehículo);
// crear, editar y borrar pide token + permiso, y el service valida que sea el dueño
@ApiTags('Cars')
@Controller('car')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class CarController {
  constructor(private readonly carService: CarService) {}

  // el dueño sale del token
  @ApiOperation({ summary: 'Create a vehicle (owner from the token)' })
  @Post()
  @Permissions('create_car')
  create(@Body() createCarDto: CreateCarDto, @Req() req: AuthenticatedRequest) {
    return this.carService.create(createCarDto, req.user!);
  }

  @ApiOperation({ summary: 'List vehicles' })
  @Get()
  @Public()
  findAll() {
    return this.carService.findAll();
  }

  // OJO: las rutas fijas deben ir antes de @Get(':id')
  // ej: /car/filter?type=moto&brand=yamaha  o  /car/filter?text=370z
  @ApiQuery({ name: 'type', required: false, description: 'carro or moto', enum: CarType })
  @ApiQuery({ name: 'brand', required: false, description: 'Brand name' })
  @ApiQuery({ name: 'text', required: false, description: 'Free text (model, name...)' })
  @ApiOperation({ summary: 'Filter vehicles by type, brand or text' })
  @Get('filter')
  @Public()
  findWithFilters(
    // tipo inválido (ej. camion) -> 400
    @Query('type', new ParseEnumPipe(CarType, { optional: true }))
    type?: CarType,
    @Query('brand') brand?: string,
    @Query('text') text?: string,
  ) {
    return this.carService.findWithFilters({ type, brand, text });
  }

  // destacados. ej: /car/featured?type=moto&limit=4 (sin type -> carros y motos)
  @ApiQuery({ name: 'type', required: false, description: 'carro or moto (without it: both)', enum: CarType })
  @ApiQuery({ name: 'limit', required: false, description: 'How many (default 6)', type: Number })
  @ApiOperation({ summary: 'Featured vehicles' })
  @Get('featured')
  @Public()
  findFeatured(
    @Query('type', new ParseEnumPipe(CarType, { optional: true }))
    type?: CarType,
    @Query('limit', new DefaultValuePipe(6), ParseIntPipe) limit?: number,
  ) {
    return this.carService.findFeatured(type, limit);
  }

  // builds populares por likes y comentarios
  @ApiQuery({ name: 'limit', required: false, description: 'How many (default 6)', type: Number })
  @ApiOperation({ summary: 'Popular builds by likes and comments' })
  @Get('popular-builds')
  @Public()
  findPopularBuilds(
    @Query('limit', new DefaultValuePipe(6), ParseIntPipe) limit?: number,
  ) {
    return this.carService.findPopularBuilds(limit);
  }

  // buscador de Discover -> vehículos, usuarios y marcas. ej: /car/search?q=nissan
  @ApiOperation({ summary: 'Discover search: vehicles, users and brands' })
  @Get('search')
  @Public()
  search(@Query('q') text: string) {
    return this.carService.search(text);
  }

  @ApiOperation({ summary: 'Vehicles of a user' })
  @Get('user/:userId')
  @Public()
  findByUser(@Param('userId', ParseIntPipe) userId: number) {
    return this.carService.findByUser(String(userId));
  }

  // esta ruta debe ir antes de:id/share para validar el id como número.
  @ApiOperation({ summary: 'Public share link of a vehicle' })
  @Get(':id/share')
  @Public()
  share(@Param('id', ParseIntPipe) id: number) {
    return this.carService.getShareLink(id);
  }

  @ApiOperation({ summary: 'Vehicle profile' })
  @Get(':id')
  @Public()
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.carService.findOne(id);
  }

  // solo el dueño
  @ApiOperation({ summary: 'Set as my main vehicle' })
  @Patch(':id/principal')
  @Permissions('update_car')
  setPrincipal(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.carService.setPrincipal(id, req.user!);
  }

  // solo el dueño
  @ApiOperation({ summary: 'Edit my vehicle' })
  @Patch(':id')
  @Permissions('update_car')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateCarDto: UpdateCarDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.carService.update(id, updateCarDto, req.user!);
  }

  // el dueño (o un admin que modera)
  @ApiOperation({ summary: 'Delete my vehicle (or admin moderation)' })
  @Delete(':id')
  @Permissions('delete_car')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.carService.remove(id, req.user!);
  }
}
