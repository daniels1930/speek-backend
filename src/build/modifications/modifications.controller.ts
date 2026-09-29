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

import { ModificationStatus } from '../../entities/modifications.entity';

import { ModificationsService } from './modifications.service';
import { CreateModificationDto } from './dto/create-modification.dto';
import { CreateModificationFromProductDto } from './dto/create-modification-from-product.dto';
import { UpdateModificationDto } from './dto/update-modification.dto';

@Controller('modifications')
export class ModificationsController {
  constructor(private readonly modificationsService: ModificationsService) {}

  @Post()
  create(@Body() createModificationDto: CreateModificationDto) {
    return this.modificationsService.create(createModificationDto);
  }

  @Post('from-product')
  createFromProduct(
    @Body() createModificationFromProductDto: CreateModificationFromProductDto,
  ) {
    return this.modificationsService.createFromProduct(
      createModificationFromProductDto,
    );
  }

  @Get()
  findAll() {
    return this.modificationsService.findAll();
  }

  // OJO: las rutas fijas deben ir antes de @Get(':id')
  @Get('car/:carId/current')
  findCurrentBuild(@Param('carId', ParseIntPipe) carId: number) {
    return this.modificationsService.findByCarAndStatus(
      carId,
      ModificationStatus.Installed,
    );
  }

  @Get('car/:carId/planned')
  findPlanned(@Param('carId', ParseIntPipe) carId: number) {
    return this.modificationsService.findByCarAndStatus(
      carId,
      ModificationStatus.Planned,
    );
  }

  @Get('car/:carId/history')
  findHistory(@Param('carId', ParseIntPipe) carId: number) {
    return this.modificationsService.findHistory(carId);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.modificationsService.findOne(id);
  }

  @Patch(':id/install')
  install(@Param('id', ParseIntPipe) id: number) {
    return this.modificationsService.install(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateModificationDto: UpdateModificationDto,
  ) {
    return this.modificationsService.update(id, updateModificationDto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.modificationsService.remove(id);
  }
}
