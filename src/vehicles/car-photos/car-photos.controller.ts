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

  // OJO: debe ir antes de @Get(':id')
  @Get('car/:carId')
  findByCar(@Param('carId', ParseIntPipe) carId: number) {
    return this.carPhotosService.findByCar(carId);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.carPhotosService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateCarPhotoDto: UpdateCarPhotoDto,
  ) {
    return this.carPhotosService.update(id, updateCarPhotoDto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.carPhotosService.remove(id);
  }
}
