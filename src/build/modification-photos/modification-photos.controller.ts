import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseIntPipe,
} from '@nestjs/common';

import { ModificationPhotosService } from './modification-photos.service';
import { CreateModificationPhotoDto } from './dto/create-modification-photo.dto';
import { UpdateModificationPhotoDto } from './dto/update-modification-photo.dto';

@Controller('modification-photos')
export class ModificationPhotosController {
  constructor(
    private readonly modificationPhotosService: ModificationPhotosService,
  ) {}

  @Post()
  create(@Body() createModificationPhotoDto: CreateModificationPhotoDto) {
    return this.modificationPhotosService.create(createModificationPhotoDto);
  }

  @Get()
  findAll() {
    return this.modificationPhotosService.findAll();
  }

  // OJO: debe ir antes de @Get(':id')
  @Get('modification/:modificationId')
  findByModification(
    @Param('modificationId', ParseIntPipe) modificationId: number,
  ) {
    return this.modificationPhotosService.findByModification(modificationId);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.modificationPhotosService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateModificationPhotoDto: UpdateModificationPhotoDto,
  ) {
    return this.modificationPhotosService.update(
      id,
      updateModificationPhotoDto,
    );
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.modificationPhotosService.remove(id);
  }
}
