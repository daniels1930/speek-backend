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

import { CarPhotosService } from './car-photos.service';
import { CreateCarPhotoDto } from './dto/create-car-photo.dto';
import { UpdateCarPhotoDto } from './dto/update-car-photo.dto';

@ApiTags('Car photos')
@Controller('car-photos')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class CarPhotosController {
  constructor(private readonly carPhotosService: CarPhotosService) {}

  // solo el dueño sube fotos a su galería
  @ApiOperation({ summary: 'Upload a photo to my vehicle gallery' })
  @Post()
  @Permissions('manage_car_photos')
  create(
    @Body() createCarPhotoDto: CreateCarPhotoDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.carPhotosService.create(createCarPhotoDto, req.user!);
  }

  @ApiOperation({ summary: 'List all car photos' })
  @Get()
  @Public()
  findAll() {
    return this.carPhotosService.findAll();
  }

  // OJO: debe ir antes de @Get(':id')
  @ApiOperation({ summary: 'Gallery of a vehicle' })
  @Get('car/:carId')
  @Public()
  findByCar(@Param('carId', ParseIntPipe) carId: number) {
    return this.carPhotosService.findByCar(carId);
  }

  @ApiOperation({ summary: 'Get a car photo' })
  @Get(':id')
  @Public()
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.carPhotosService.findOne(id);
  }

  @ApiOperation({ summary: 'Update a photo of my vehicle' })
  @Patch(':id')
  @Permissions('manage_car_photos')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateCarPhotoDto: UpdateCarPhotoDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.carPhotosService.update(id, updateCarPhotoDto, req.user!);
  }

  @ApiOperation({ summary: 'Delete a photo of my vehicle' })
  @Delete(':id')
  @Permissions('manage_car_photos')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.carPhotosService.remove(id, req.user!);
  }
}
