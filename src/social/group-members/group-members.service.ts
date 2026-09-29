
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Group } from '../../entities/group.entity';
import { GroupMembers } from '../../entities/groupmembers.entity';
import { User } from '../../entities/user.entity';
import { CreateGroupMemberDto } from './dto/create-group-member.dto';
import { UpdateGroupMemberDto } from './dto/update-group-member.dto';

// Unirse (SUP-69) y salir (SUP-70) de un grupo.
@Injectable()
export class GroupMembersService {
  constructor(
    @InjectRepository(GroupMembers)
    private readonly groupMembersRepository: Repository<GroupMembers>,
    @InjectRepository(Group)
    private readonly groupRepository: Repository<Group>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  private async buscarGrupo(groupId: string) {
    const group = await this.groupRepository.findOneBy({ id: groupId });
    if (!group) throw new NotFoundException(`No existe un grupo con id ${groupId}`);
    return group;
  }

  private async buscarUsuario(userId: string) {
    const user = await this.userRepository.findOneBy({ id: userId });
    if (!user) throw new NotFoundException(`No existe un usuario con id ${userId}`);
    return user;
  }

  // group_id y user_id son insert:false en la entidad -> INSERT a mano (mismo patrón que CartService).
  async create(dto: CreateGroupMemberDto) {
    await this.buscarGrupo(dto.group_id);
    await this.buscarUsuario(dto.user_id);

    const yaEsMiembro = await this.groupMembersRepository.findOneBy({
      group_id: dto.group_id,
      user_id: dto.user_id,
    });
    if (yaEsMiembro) {
      throw new ConflictException('El usuario ya es miembro de este grupo');
    }

    const filas = await this.groupMembersRepository.query(
      'INSERT INTO "public"."GroupMembers"("group_id", "user_id") VALUES ($1, $2) RETURNING "id"',
      [dto.group_id, dto.user_id],
    );
    return this.findOne(filas[0].id);
  }

  findAll(groupId?: string, userId?: string) {
    const where: Record<string, string> = {};
    if (groupId) where.group_id = groupId;
    if (userId) where.user_id = userId;

    return this.groupMembersRepository.find({
      where,
      relations: { group: true, user: true },
      order: { joined_at: 'DESC' },
    });
  }

  async findOne(id: string) {
    const member = await this.groupMembersRepository.findOne({
      where: { id },
      relations: { group: true, user: true },
    });
    if (!member) throw new NotFoundException(`No existe una membresía con id ${id}`);
    return member;
  }

  // Una membresía no tiene nada editable: para "cambiar" se sale y se vuelve a unir.
  update(_id: string, _dto: UpdateGroupMemberDto) {
    throw new BadRequestException('Una membresía no se edita: sal del grupo y únete de nuevo si es necesario');
  }

  async remove(id: string) {
    const member = await this.findOne(id);
    return this.groupMembersRepository.remove(member);
  }
}