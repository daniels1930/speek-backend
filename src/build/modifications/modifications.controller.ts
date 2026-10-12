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
import { ApiOperation, ApiTags } from '@nestjs/swagger';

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
@ApiTags('Modifications (build)')
@Controller('modifications')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ModificationsController {
  constructor(private readonly modificationsService: ModificationsService) {}

  @ApiOperation({ summary: 'Add a modification to a vehicle build (owner)' })
  @Post()
  @Permissions('manage_build')
  create(
    @Body() createModificationDto: CreateModificationDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.modificationsService.create(createModificationDto, req.user!);
  }

  @ApiOperation({ summary: 'Add a modification from a shop product (owner)' })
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

  @ApiOperation({ summary: 'List all modifications' })
  @Get()
  @Public()
  findAll() {
    return this.modificationsService.findAll();
  }

  // OJO: las rutas fijas deben ir antes de @Get(':id')
  // CURRENT BUILD
  @ApiOperation({ summary: 'Current build of a vehicle (installed mods)' })
  @Get('car/:carId/current')
  @Public()
  findCurrentBuild(@Param('carId', ParseIntPipe) carId: number) {
    return this.modificationsService.findByCarAndStatus(
      carId,
      ModificationStatus.Installed,
    );
  }

  @ApiOperation({ summary: 'Planned modifications of a vehicle' })
  @Get('car/:carId/planned')
  @Public()
  findPlanned(@Param('carId', ParseIntPipe) carId: number) {
    return this.modificationsService.findByCarAndStatus(
      carId,
      ModificationStatus.Planned,
    );
  }

  // historial
  @ApiOperation({ summary: 'Modification history of a vehicle' })
  @Get('car/:carId/history')
  @Public()
  findHistory(@Param('carId', ParseIntPipe) carId: number) {
    return this.modificationsService.findHistory(carId);
  }

  @ApiOperation({ summary: 'Get a modification' })
  @Get(':id')
  @Public()
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.modificationsService.findOne(id);
  }

  @ApiOperation({ summary: 'Mark a planned modification as installed (owner)' })
  @Patch(':id/install')
  @Permissions('manage_build')
  install(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.modificationsService.install(id, req.user!);
  }

  @ApiOperation({ summary: 'Update a modification (owner)' })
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

  @ApiOperation({ summary: 'Delete a modification (owner)' })
  @Delete(':id')
  @Permissions('manage_build')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.modificationsService.remove(id, req.user!);
  }
}
