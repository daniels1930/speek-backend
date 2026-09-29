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
} from '@nestjs/common';

import { ModificationCatalogService } from './modification-catalog.service';
import { CreateModificationCatalogDto } from './dto/create-modification-catalog.dto';
import { UpdateModificationCatalogDto } from './dto/update-modification-catalog.dto';

@Controller('modification-catalog')
export class ModificationCatalogController {
  constructor(
    private readonly modificationCatalogService: ModificationCatalogService,
  ) {}

  @Post()
  create(@Body() createModificationCatalogDto: CreateModificationCatalogDto) {
    return this.modificationCatalogService.create(createModificationCatalogDto);
  }

  // ej: /modification-catalog?category=Suspensión
  @Get()
  findAll(@Query('category') category?: string) {
    return this.modificationCatalogService.findAll(category);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.modificationCatalogService.findOne(id);
  }

  @Patch(':id')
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
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.modificationCatalogService.remove(id);
  }
}
