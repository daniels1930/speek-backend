import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Roles } from '../../entities/roles.entity';
import { User } from '../../entities/user.entity';

import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(Roles)
    private readonly rolesRepository: Repository<Roles>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async create(dto: CreateRoleDto) {
    if (await this.rolesRepository.existsBy({ role_name: dto.role_name })) {
      throw new ConflictException('A role with this name already exists');
    }
    return this.rolesRepository.save(this.rolesRepository.create(dto));
  }

  // Cada rol con sus permisos
  findAll() {
    return this.rolesRepository.find({
      relations: { role_permissions: { permission: true } },
      order: { id: 'ASC' },
    });
  }

  async findOne(id: string) {
    const role = await this.rolesRepository.findOne({
      where: { id },
      relations: { role_permissions: { permission: true } },
    });
    if (!role) {
      throw new NotFoundException(`Role with id ${id} not found`);
    }
    return role;
  }

  async update(id: string, dto: UpdateRoleDto) {
    const role = await this.findOne(id);
    if (dto.role_name && dto.role_name !== role.role_name) {
      if (await this.rolesRepository.existsBy({ role_name: dto.role_name })) {
        throw new ConflictException('A role with this name already exists');
      }
      await this.rolesRepository.update(id, dto);
    }
    return this.findOne(id);
  }

  // No se borra un rol que todavía tienen usuarios (los dejaría sin rol)
  async remove(id: string) {
    const role = await this.findOne(id);
    if (await this.userRepository.existsBy({ role: { id } })) {
      throw new ConflictException(
        'Cannot delete this role because it is assigned to users',
      );
    }
    await this.rolesRepository.manager.transaction(async (manager) => {
      await manager.delete('RolePermissions', { role_id: id });
      await manager.delete(Roles, { id: role.id });
    });
    return { id };
  }
}
