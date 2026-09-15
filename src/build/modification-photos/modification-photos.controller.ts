import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { ModificationPhotosService } from './modification-photos.service';
import { CreateModificationPhotoDto } from './dto/create-modification-photo.dto';
import { UpdateModificationPhotoDto } from './dto/update-modification-photo.dto';

@Controller('modification-photos')
export class ModificationPhotosController {
  constructor(private readonly modificationPhotosService: ModificationPhotosService) {}

  @Post()
  create(@Body() createModificationPhotoDto: CreateModificationPhotoDto) {
    return this.modificationPhotosService.create(createModificationPhotoDto);
  }

  @Get()
  findAll() {
    return this.modificationPhotosService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.modificationPhotosService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateModificationPhotoDto: UpdateModificationPhotoDto) {
    return this.modificationPhotosService.update(+id, updateModificationPhotoDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.modificationPhotosService.remove(+id);
  }
}
