import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  ParseIntPipe,
  ParseUUIDPipe,
  Query,
} from '@nestjs/common';

import { SavedCarsContext } from '../../entities/savedcars.entity';

import { SavedCarsService } from './saved-cars.service';
import { CreateSavedCarDto } from './dto/create-saved-car.dto';

@Controller('saved-cars')
export class SavedCarsController {
  constructor(private readonly savedCarsService: SavedCarsService) {}

  @Post()
  create(@Body() createSavedCarDto: CreateSavedCarDto) {
    return this.savedCarsService.create(createSavedCarDto);
  }

  @Get()
  findAll() {
    return this.savedCarsService.findAll();
  }

  // OJO: debe ir antes de @Get(':id')
  // ej: /saved-cars/user/<uuid>?context=dream_garage
  @Get('user/:userId')
  findByUser(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Query('context') context?: SavedCarsContext,
  ) {
    return this.savedCarsService.findByUser(userId, context);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.savedCarsService.findOne(id);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.savedCarsService.remove(id);
  }
}
