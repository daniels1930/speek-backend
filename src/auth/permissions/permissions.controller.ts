import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { ParseBigintPipe } from '../../community/common/parse-bigint.pipe';
import { Permissions } from '../decorators/permissions.decorator';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { PermissionsGuard } from '../guards/permissions.guard';

import { CreatePermissionDto } from './dto/create-permission.dto';
import { UpdatePermissionDto } from './dto/update-permission.dto';
import { PermissionsService } from './permissions.service';

// Todo el CRUD de permisos es del admin
@ApiTags('Permissions')
@Controller('permissions')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Permissions('manage_roles')
export class PermissionsController {
  constructor(private readonly permissionsService: PermissionsService) {}

  @ApiOperation({ summary: 'Create a permission' })
  @Post()
  create(@Body() dto: CreatePermissionDto) {
    return this.permissionsService.create(dto);
  }

  @ApiOperation({ summary: 'List permissions' })
  @Get()
  findAll() {
    return this.permissionsService.findAll();
  }

  @ApiOperation({ summary: 'Get a permission' })
  @Get(':id')
  findOne(@Param('id', ParseBigintPipe) id: string) {
    return this.permissionsService.findOne(id);
  }

  @ApiOperation({ summary: 'Update a permission' })
  @Patch(':id')
  update(
    @Param('id', ParseBigintPipe) id: string,
    @Body() dto: UpdatePermissionDto,
  ) {
    return this.permissionsService.update(id, dto);
  }

  @ApiOperation({ summary: 'Delete a permission' })
  @Delete(':id')
  remove(@Param('id', ParseBigintPipe) id: string) {
    return this.permissionsService.remove(id);
  }
}
