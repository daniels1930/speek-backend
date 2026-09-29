import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  ParseIntPipe,
  ParseUUIDPipe,
} from '@nestjs/common';

import { GarageService } from './garage.service';
import { CreateGarageDto } from './dto/create-garage.dto';

@Controller('garage')
export class GarageController {
  constructor(private readonly garageService: GarageService) {}

  @Post()
  create(@Body() createGarageDto: CreateGarageDto) {
    return this.garageService.create(createGarageDto);
  }

  @Get()
  findAll() {
    return this.garageService.findAll();
  }

  // OJO: debe ir antes de @Get(':id')
  @Get('user/:userId')
  findByUser(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.garageService.findByUser(userId);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.garageService.findOne(id);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.garageService.remove(id);
  }
}
