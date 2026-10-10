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

import { Permissions } from '../../auth/decorators/permissions.decorator';
import { Public } from '../../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';

import { ModificationPhotosService } from './modification-photos.service';
import { CreateModificationPhotoDto } from './dto/create-modification-photo.dto';
import { UpdateModificationPhotoDto } from './dto/update-modification-photo.dto';

@Controller('modification-photos')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ModificationPhotosController {
  constructor(
    private readonly modificationPhotosService: ModificationPhotosService,
  ) {}

  // fotos de antes / después (solo el dueño)
  @Post()
  @Permissions('manage_build')
  create(
    @Body() createModificationPhotoDto: CreateModificationPhotoDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.modificationPhotosService.create(
      createModificationPhotoDto,
      req.user!,
    );
  }

  @Get()
  @Public()
  findAll() {
    return this.modificationPhotosService.findAll();
  }

  // OJO: debe ir antes de @Get(':id')
  @Get('modification/:modificationId')
  @Public()
  findByModification(
    @Param('modificationId', ParseIntPipe) modificationId: number,
  ) {
    return this.modificationPhotosService.findByModification(modificationId);
  }

  @Get(':id')
  @Public()
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.modificationPhotosService.findOne(id);
  }

  @Patch(':id')
  @Permissions('manage_build')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateModificationPhotoDto: UpdateModificationPhotoDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.modificationPhotosService.update(
      id,
      updateModificationPhotoDto,
      req.user!,
    );
  }

  @Delete(':id')
  @Permissions('manage_build')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.modificationPhotosService.remove(id, req.user!);
  }
}
