import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { CarPhotosService } from './car-photos.service';
import { CreateCarPhotoDto } from './dto/create-car-photo.dto';
import { UpdateCarPhotoDto } from './dto/update-car-photo.dto';

@Controller('car-photos')
export class CarPhotosController {
  constructor(private readonly carPhotosService: CarPhotosService) {}

  @Post()
  create(@Body() createCarPhotoDto: CreateCarPhotoDto) {
    return this.carPhotosService.create(createCarPhotoDto);
  }

  @Get()
  findAll() {
    return this.carPhotosService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.carPhotosService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateCarPhotoDto: UpdateCarPhotoDto) {
    return this.carPhotosService.update(+id, updateCarPhotoDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.carPhotosService.remove(+id);
  }
}
