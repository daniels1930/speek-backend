import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { SavedCarsService } from './saved-cars.service';
import { CreateSavedCarDto } from './dto/create-saved-car.dto';
import { UpdateSavedCarDto } from './dto/update-saved-car.dto';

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

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.savedCarsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateSavedCarDto: UpdateSavedCarDto) {
    return this.savedCarsService.update(+id, updateSavedCarDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.savedCarsService.remove(+id);
  }
}
