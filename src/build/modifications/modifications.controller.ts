import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseIntPipe,
  Req,
  UseGuards,
} from '@nestjs/common';

import { Permissions } from '../../auth/decorators/permissions.decorator';
import { Public } from '../../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';
import { ModificationStatus } from '../../entities/modifications.entity';

import { ModificationsService } from './modifications.service';
import { CreateModificationDto } from './dto/create-modification.dto';
import { CreateModificationFromProductDto } from './dto/create-modification-from-product.dto';
import { UpdateModificationDto } from './dto/update-modification.dto';

// El build se ve públicamente (pestaña Build del perfil del vehículo );
// solo el dueño del vehículo lo modifica
@Controller('modifications')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ModificationsController {
  constructor(private readonly modificationsService: ModificationsService) {}

  @Post()
  @Permissions('manage_build')
  create(
    @Body() createModificationDto: CreateModificationDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.modificationsService.create(createModificationDto, req.user!);
  }

  @Post('from-product')
  @Permissions('manage_build')
  createFromProduct(
    @Body() createModificationFromProductDto: CreateModificationFromProductDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.modificationsService.createFromProduct(
      createModificationFromProductDto,
      req.user!,
    );
  }

  @Get()
  @Public()
  findAll() {
    return this.modificationsService.findAll();
  }

  // OJO: las rutas fijas deben ir antes de @Get(':id')
  // CURRENT BUILD
  @Get('car/:carId/current')
  @Public()
  findCurrentBuild(@Param('carId', ParseIntPipe) carId: number) {
    return this.modificationsService.findByCarAndStatus(
      carId,
      ModificationStatus.Installed,
    );
  }

  @Get('car/:carId/planned')
  @Public()
  findPlanned(@Param('carId', ParseIntPipe) carId: number) {
    return this.modificationsService.findByCarAndStatus(
      carId,
      ModificationStatus.Planned,
    );
  }

  // historial
  @Get('car/:carId/history')
  @Public()
  findHistory(@Param('carId', ParseIntPipe) carId: number) {
    return this.modificationsService.findHistory(carId);
  }

  @Get(':id')
  @Public()
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.modificationsService.findOne(id);
  }

  @Patch(':id/install')
  @Permissions('manage_build')
  install(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.modificationsService.install(id, req.user!);
  }

  @Patch(':id')
  @Permissions('manage_build')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateModificationDto: UpdateModificationDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.modificationsService.update(
      id,
      updateModificationDto,
      req.user!,
    );
  }

  @Delete(':id')
  @Permissions('manage_build')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.modificationsService.remove(id, req.user!);
  }
}
