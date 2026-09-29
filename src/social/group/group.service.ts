import { Injectable } from '@nestjs/common';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, QueryFailedError, Repository } from 'typeorm';
import { Group } from '../../entities/group.entity';
import { GroupMembers } from '../../entities/groupmembers.entity';
import { User } from '../../entities/user.entity';
import { CreateGroupDto } from './dto/create-group.dto';
import { UpdateGroupDto } from './dto/update-group.dto';

// Lógica de negocio de Grupos (SUP-67 listar, SUP-68 buscar, SUP-71 crear).

@Injectable()
export class GroupService {
  constructor(
    @InjectRepository(Group)
    private readonly groupRepository: Repository<Group>,
    // Necesario para validar que el creador exista antes de crear el grupo.
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly dataSource: DataSource,
  ) {}

  // Verifica que el usuario exista; 404 si no.
  private async buscarUsuario(userId: string) {
    const user = await this.userRepository.findOneBy({ id: userId });
    if (!user) {
      throw new NotFoundException(`No existe un usuario con id ${userId}`);
    }
    return user;
  }

  // Crea el grupo. creator_id es insert:false en la entidad (igual que category_id
  // en Product), así que el INSERT se escribe a mano con el FK explícito —
  // mismo patrón usado en CartService para user_id/product_id.
  async create(dto: CreateGroupDto) {
    await this.buscarUsuario(dto.creator_id);

    const filas = await this.groupRepository.query(
      'INSERT INTO "public"."Group"("name", "description", "creator_id", "photo", "related_brand") VALUES ($1, $2, $3, $4, $5) RETURNING "id"',
      [dto.name, dto.description ?? null, dto.creator_id, dto.photo ?? null, dto.related_brand ?? null],
    );
    return this.findOne(filas[0].id);
  }

  // Lista grupos (SUP-67), con búsqueda simple por nombre (SUP-68).
  findAll(search?: string) {
    const query = this.groupRepository
      .createQueryBuilder('group')
      .leftJoinAndSelect('group.creator', 'creator');

    if (search && search.trim() !== '') {
      query.andWhere('group.name ILIKE :search', { search: `%${search.trim()}%` });
    }

    return query.orderBy('group.created_at', 'DESC').getMany();
  }

  async findOne(id: string) {
    const group = await this.groupRepository.findOne({
      where: { id },
      relations: { creator: true },
    });
    if (!group) {
      throw new NotFoundException(`No existe un grupo con id ${id}`);
    }
    return group;
  }

  async update(id: string, dto: UpdateGroupDto) {
    const group = await this.groupRepository.preload({ id, ...dto });
    if (!group) {
      throw new NotFoundException(`No existe un grupo con id ${id}`);
    }
    await this.groupRepository.save(group);
    return this.findOne(id);
  }

  // Elimina el grupo. Primero borra sus filas de GroupMembers (en transacción),
  // igual que ProductService borra las fotos antes del producto. Si el grupo
  // todavía tiene Posts asociados, la base de datos rechaza el borrado —
  // se atrapa ese error y se devuelve un 409 en vez de que la app truene.
  async remove(id: string) {
    const group = await this.findOne(id);
    try {
      return await this.dataSource.transaction(async (manager) => {
        await manager.delete(GroupMembers, { group_id: id });
        return manager.remove(group);
      });
    } catch (error) {
      if (error instanceof QueryFailedError && (error.driverError as { code?: string })?.code === '23503') {
        throw new ConflictException(
          'No se puede eliminar el grupo porque todavía tiene publicaciones asociadas',
        );
      }
      throw error;
    }
  }
}