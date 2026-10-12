import {
  Controller,
  Get,
  Post,
  Param,
  Delete,
  ParseIntPipe,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { Permissions } from '../../auth/decorators/permissions.decorator';
import { Public } from '../../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';

import { GarageService } from './garage.service';

@ApiTags('Garage')
@Controller('garage')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class GarageController {
  constructor(private readonly garageService: GarageService) {}

  // Crea MI garage (normalmente se crea solo con el primer vehículo)
  @ApiOperation({ summary: 'Create my garage' })
  @Post()
  @Permissions('create_car')
  create(@Req() req: AuthenticatedRequest) {
    return this.garageService.create(req.user!.id);
  }

  @ApiOperation({ summary: 'List garages' })
  @Get()
  @Public()
  findAll() {
    return this.garageService.findAll();
  }

  // OJO: debe ir antes de @Get(':id')
  // el garage de un usuario con sus vehículos
  @ApiOperation({ summary: 'Garage of a user with their vehicles' })
  @Get('user/:userId')
  @Public()
  findByUser(@Param('userId', ParseIntPipe) userId: number) {
    return this.garageService.findByUser(String(userId));
  }

  @ApiOperation({ summary: 'Get a garage' })
  @Get(':id')
  @Public()
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.garageService.findOne(id);
  }

  @ApiOperation({ summary: 'Delete my garage' })
  @Delete(':id')
  @Permissions('delete_car')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.garageService.remove(id, req.user!);
  }
}
