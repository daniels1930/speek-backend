import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Permissions } from '../../entities/permissions.entity';
import { RolePermissions } from '../../entities/rolepermissions.entity';
import { Roles } from '../../entities/roles.entity';

import { RolePermissionsController } from './role-permissions.controller';
import { RolePermissionsService } from './role-permissions.service';

@Module({
  imports: [TypeOrmModule.forFeature([RolePermissions, Roles, Permissions])],
  controllers: [RolePermissionsController],
  providers: [RolePermissionsService],
})
export class RolePermissionsModule {}
