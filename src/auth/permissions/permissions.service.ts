import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Permissions } from '../../entities/permissions.entity';
import { RolePermissions } from '../../entities/rolepermissions.entity';

import { CreatePermissionDto } from './dto/create-permission.dto';
import { UpdatePermissionDto } from './dto/update-permission.dto';

@Injectable()
export class PermissionsService {
  constructor(
    @InjectRepository(Permissions)
    private readonly permissionsRepository: Repository<Permissions>,
  ) {}

  async create(dto: CreatePermissionDto) {
    if (await this.permissionsRepository.existsBy({ code: dto.code })) {
      throw new ConflictException('A permission with this code already exists');
    }
    return this.permissionsRepository.save(
      this.permissionsRepository.create(dto),
    );
  }

  findAll() {
    return this.permissionsRepository.find({ order: { code: 'ASC' } });
  }

  async findOne(id: string) {
    const permission = await this.permissionsRepository.findOneBy({ id });
    if (!permission) {
      throw new NotFoundException(`Permission with id ${id} not found`);
    }
    return permission;
  }

  async update(id: string, dto: UpdatePermissionDto) {
    const permission = await this.findOne(id);
    if (
      dto.code &&
      dto.code !== permission.code &&
      (await this.permissionsRepository.existsBy({ code: dto.code }))
    ) {
      throw new ConflictException('A permission with this code already exists');
    }
    if (Object.keys(dto).length > 0) {
      await this.permissionsRepository.update(id, dto);
    }
    return this.findOne(id);
  }

  // Al borrar un permiso se le quita a todos los roles que lo tenían
  async remove(id: string) {
    await this.findOne(id);
    await this.permissionsRepository.manager.transaction(async (manager) => {
      await manager.delete(RolePermissions, { permission_id: id });
      await manager.delete(Permissions, { id });
    });
    return { id };
  }
}
