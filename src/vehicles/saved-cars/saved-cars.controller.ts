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

import { Permissions } from '../../auth/decorators/permissions.decorator';
import { Public } from '../../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';
import { SavedCarsContext } from '../../entities/savedcars.entity';

import { SavedCarsService } from './saved-cars.service';
import { CreateSavedCarDto } from './dto/create-saved-car.dto';

@Controller('saved-cars')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class SavedCarsController {
  constructor(private readonly savedCarsService: SavedCarsService) {}

  // favoritos / Dream Garage / seguir: la lista es del usuario del token
  @Post()
  @Permissions('save_car')
  create(
    @Body() createSavedCarDto: CreateSavedCarDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.savedCarsService.create(createSavedCarDto, req.user!);
  }

  // Todas las listas de todos los usuarios: solo el panel de administración
  @Get()
  @Permissions('access_admin_panel')
  findAll() {
    return this.savedCarsService.findAll();
  }

  // OJO: las rutas fijas van antes de @Get(':id')
  // MIS listas. ej: /saved-cars/me?context=dream_garage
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
  @Get('car/:carId')
  @Public()
  findByCar(
    @Param('carId', ParseIntPipe) carId: number,
    @Query('context', new ParseEnumPipe(SavedCarsContext, { optional: true }))
    context?: SavedCarsContext,
  ) {
    return this.savedCarsService.findByCar(carId, context);
  }

  @Get(':id')
  @Public()
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.savedCarsService.findOne(id);
  }

  // quitar de la lista (solo el dueño de la lista)
  @Delete(':id')
  @Permissions('save_car')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.savedCarsService.remove(id, req.user!);
  }
}
