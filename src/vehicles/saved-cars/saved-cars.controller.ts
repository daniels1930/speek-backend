import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  ParseEnumPipe,
  ParseIntPipe,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

import { Permissions } from '../../auth/decorators/permissions.decorator';
import { Public } from '../../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';
import { SavedCarsContext } from '../../entities/savedcars.entity';

import { SavedCarsService } from './saved-cars.service';
import { CreateSavedCarDto } from './dto/create-saved-car.dto';

@ApiTags('Saved cars')
@Controller('saved-cars')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class SavedCarsController {
  constructor(private readonly savedCarsService: SavedCarsService) {}

  // favoritos / Dream Garage / seguir: la lista es del usuario del token
  @ApiOperation({ summary: 'Save a vehicle to favorites, Dream Garage or following' })
  @Post()
  @Permissions('save_car')
  create(
    @Body() createSavedCarDto: CreateSavedCarDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.savedCarsService.create(createSavedCarDto, req.user!);
  }

  // Todas las listas de todos los usuarios: solo el panel de administración
  @ApiOperation({ summary: 'All saved lists of all users (admin)' })
  @Get()
  @Permissions('access_admin_panel')
  findAll() {
    return this.savedCarsService.findAll();
  }

  // OJO: las rutas fijas van antes de @Get(':id')
  // MIS listas. ej: /saved-cars/me?context=dream_garage
  @ApiBearerAuth()
  @ApiQuery({ name: 'context', required: false, description: 'Which list', enum: SavedCarsContext })
  @ApiOperation({ summary: 'My saved lists' })
  @Get('me')
  findMine(
    @Req() req: AuthenticatedRequest,
    @Query('context', new ParseEnumPipe(SavedCarsContext, { optional: true }))
    context?: SavedCarsContext,
  ) {
    return this.savedCarsService.findByUser(req.user!.id, context);
  }

  // los favoritos se ven desde el perfil del usuario
  // ej: /saved-cars/user/2?context=dream_garage
  @ApiQuery({ name: 'context', required: false, description: 'Which list', enum: SavedCarsContext })
  @ApiOperation({ summary: 'Saved lists of a user' })
  @Get('user/:userId')
  @Public()
  findByUser(
    @Param('userId', ParseIntPipe) userId: number,
    // lista inválida (ej. xyz) -> 400
    @Query('context', new ParseEnumPipe(SavedCarsContext, { optional: true }))
    context?: SavedCarsContext,
  ) {
    return this.savedCarsService.findByUser(String(userId), context);
  }

  // seguidores de un vehículo. ej: /saved-cars/car/3?context=following
  @ApiQuery({ name: 'context', required: false, description: 'Which list', enum: SavedCarsContext })
  @ApiOperation({ summary: 'Users who saved or follow a vehicle' })
  @Get('car/:carId')
  @Public()
  findByCar(
    @Param('carId', ParseIntPipe) carId: number,
    @Query('context', new ParseEnumPipe(SavedCarsContext, { optional: true }))
    context?: SavedCarsContext,
  ) {
    return this.savedCarsService.findByCar(carId, context);
  }

  @ApiOperation({ summary: 'Get a saved entry' })
  @Get(':id')
  @Public()
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.savedCarsService.findOne(id);
  }

  // quitar de la lista (solo el dueño de la lista)
  @ApiOperation({ summary: 'Remove a vehicle from my list' })
  @Delete(':id')
  @Permissions('save_car')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.savedCarsService.remove(id, req.user!);
  }
}
