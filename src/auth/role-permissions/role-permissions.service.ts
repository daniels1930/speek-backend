import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Permissions } from '../../entities/permissions.entity';
import { RolePermissions } from '../../entities/rolepermissions.entity';
import { Roles } from '../../entities/roles.entity';

import { CreateRolePermissionDto } from './dto/create-role-permission.dto';

@Injectable()
export class RolePermissionsService {
  constructor(
    @InjectRepository(RolePermissions)
    private readonly rolePermissionsRepository: Repository<RolePermissions>,
    @InjectRepository(Roles)
    private readonly rolesRepository: Repository<Roles>,
    @InjectRepository(Permissions)
    private readonly permissionsRepository: Repository<Permissions>,
  ) {}

  // Darle un permiso a un rol (tabla intermedia rol-permiso, sin repetir la combinación)
  async create(dto: CreateRolePermissionDto) {
    if (!(await this.rolesRepository.existsBy({ id: dto.role_id }))) {
      throw new NotFoundException(`Role with id ${dto.role_id} not found`);
    }
    if (
      !(await this.permissionsRepository.existsBy({ id: dto.permission_id }))
    ) {
      throw new NotFoundException(`Permission with id ${dto.permission_id} not found`);
    }
    if (await this.rolePermissionsRepository.existsBy(dto)) {
      throw new ConflictException('This role already has this permission');
    }
    const saved = await this.rolePermissionsRepository.save(
      this.rolePermissionsRepository.create(dto),
    );
    return this.findOne(saved.id);
  }

  findAll(roleId?: string) {
    return this.rolePermissionsRepository.find({
      where: roleId ? { role_id: roleId } : {},
      relations: { role: true, permission: true },
      order: { id: 'ASC' },
    });
  }

  async findOne(id: string) {
    const rolePermission = await this.rolePermissionsRepository.findOne({
      where: { id },
      relations: { role: true, permission: true },
    });
    if (!rolePermission) {
      throw new NotFoundException(`Role-permission relation with id ${id} not found`);
    }
    return rolePermission;
  }

  // Quitarle el permiso al rol
  async remove(id: string) {
    await this.findOne(id);
    await this.rolePermissionsRepository.delete(id);
    return { id };
  }
}
