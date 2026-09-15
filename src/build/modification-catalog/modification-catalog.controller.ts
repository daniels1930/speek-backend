import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { ModificationCatalogService } from './modification-catalog.service';
import { CreateModificationCatalogDto } from './dto/create-modification-catalog.dto';
import { UpdateModificationCatalogDto } from './dto/update-modification-catalog.dto';

@Controller('modification-catalog')
export class ModificationCatalogController {
  constructor(private readonly modificationCatalogService: ModificationCatalogService) {}

  @Post()
  create(@Body() createModificationCatalogDto: CreateModificationCatalogDto) {
    return this.modificationCatalogService.create(createModificationCatalogDto);
  }

  @Get()
  findAll() {
    return this.modificationCatalogService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.modificationCatalogService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateModificationCatalogDto: UpdateModificationCatalogDto) {
    return this.modificationCatalogService.update(+id, updateModificationCatalogDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.modificationCatalogService.remove(+id);
  }
}
