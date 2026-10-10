import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseIntPipe,
  Query,
  UseGuards,
} from '@nestjs/common';

import { Permissions } from '../../auth/decorators/permissions.decorator';
import { Public } from '../../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';

import { ModificationCatalogService } from './modification-catalog.service';
import { CreateModificationCatalogDto } from './dto/create-modification-catalog.dto';
import { UpdateModificationCatalogDto } from './dto/update-modification-catalog.dto';

// El catálogo lo lee cualquiera (para elegir categoría) y solo el admin lo administra
@Controller('modification-catalog')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ModificationCatalogController {
  constructor(
    private readonly modificationCatalogService: ModificationCatalogService,
  ) {}

  @Post()
  @Permissions('manage_catalog')
  create(@Body() createModificationCatalogDto: CreateModificationCatalogDto) {
    return this.modificationCatalogService.create(createModificationCatalogDto);
  }

  // ej: /modification-catalog?category=Suspensión
  @Get()
  @Public()
  findAll(@Query('category') category?: string) {
    return this.modificationCatalogService.findAll(category);
  }

  @Get(':id')
  @Public()
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.modificationCatalogService.findOne(id);
  }

  @Patch(':id')
  @Permissions('manage_catalog')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateModificationCatalogDto: UpdateModificationCatalogDto,
  ) {
    return this.modificationCatalogService.update(
      id,
      updateModificationCatalogDto,
    );
  }

  @Delete(':id')
  @Permissions('manage_catalog')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.modificationCatalogService.remove(id);
  }
}
