import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';

import { ParseBigintPipe } from '../../community/common/parse-bigint.pipe';
import { Permissions } from '../decorators/permissions.decorator';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { PermissionsGuard } from '../guards/permissions.guard';

import { CreateRolePermissionDto } from './dto/create-role-permission.dto';
import { RolePermissionsService } from './role-permissions.service';

// Qué permisos tiene cada rol: solo el admin
@Controller('role-permissions')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Permissions('manage_roles')
export class RolePermissionsController {
  constructor(
    private readonly rolePermissionsService: RolePermissionsService,
  ) {}

  @Post()
  create(@Body() dto: CreateRolePermissionDto) {
    return this.rolePermissionsService.create(dto);
  }

  // ej: /role-permissions?role_id=1
  @Get()
  findAll(@Query('role_id') roleId?: string) {
    return this.rolePermissionsService.findAll(roleId);
  }

  @Get(':id')
  findOne(@Param('id', ParseBigintPipe) id: string) {
    return this.rolePermissionsService.findOne(id);
  }

  @Delete(':id')
  remove(@Param('id', ParseBigintPipe) id: string) {
    return this.rolePermissionsService.remove(id);
  }
}
