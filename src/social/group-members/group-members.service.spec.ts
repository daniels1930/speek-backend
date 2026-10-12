import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { Group } from '../../entities/group.entity';
import { GroupMembers } from '../../entities/groupmembers.entity';
import { User } from '../../entities/user.entity';

import { UpdateGroupMemberDto } from './dto/update-group-member.dto';
import { GroupMembersService } from './group-members.service';

// Fábricas de datos de prueba (se castea con "as" porque las entidades tienen muchos campos)
const buildUser = (overrides: Partial<User> = {}): User =>
  ({
    id: '7',
    name: 'Ana',
    username: 'ana',
    ...overrides,
  }) as User;

const buildGroup = (overrides: Partial<Group> = {}): Group =>
  ({
    id: '15',
    name: 'Mazda Club',
    ...overrides,
  }) as Group;

const buildMember = (overrides: Partial<GroupMembers> = {}): GroupMembers =>
  ({
    id: '31',
    group_id: '15',
    user_id: '7',
    ...overrides,
  }) as GroupMembers;

// Usuario con permiso de moderar (admin)
const buildModerator = (): User =>
  buildUser({
    id: '99',
    role: { role_permissions: [{ permission: { code: 'moderate_content' } }] },
  } as unknown as Partial<User>);

describe('GroupMembersService', () => {
  let service: GroupMembersService;

  const mockGroupMembersRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
    findOneBy: jest.fn(),
    query: jest.fn(),
    remove: jest.fn(),
  };
  const mockGroupRepository = {
    findOneBy: jest.fn(),
  };
  const mockUserRepository = {
    findOneBy: jest.fn(),
  };

  beforeEach(async () => {
    // Cleanup mocks
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GroupMembersService, // No está mockeado, es el servicio real que vamos a probar
        // Elementos que usa el servicio pero que no nos interesa probar
        { provide: getRepositoryToken(GroupMembers), useValue: mockGroupMembersRepository },
        { provide: getRepositoryToken(Group), useValue: mockGroupRepository },
        { provide: getRepositoryToken(User), useValue: mockUserRepository },
      ],
    }).compile();

    service = module.get<GroupMembersService>(GroupMembersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should insert the membership and return it with group and user', async () => {
      // ARRANGE
      const savedMember = buildMember({ id: '31', group_id: '15', user_id: '7' });
      mockGroupRepository.findOneBy.mockResolvedValue(buildGroup({ id: '15' }));
      mockUserRepository.findOneBy.mockResolvedValue(buildUser({ id: '7' }));
      mockGroupMembersRepository.findOneBy.mockResolvedValue(null); // todavía no es miembro
      mockGroupMembersRepository.query.mockResolvedValue([{ id: '31' }]);
      mockGroupMembersRepository.findOne.mockResolvedValue(savedMember);

      // ACT
      const result = await service.create({ group_id: '15', user_id: '7' });

      // ASSERT
      expect(mockGroupRepository.findOneBy).toHaveBeenCalledWith({ id: '15' });
      expect(mockUserRepository.findOneBy).toHaveBeenCalledWith({ id: '7' });
      expect(mockGroupMembersRepository.findOneBy).toHaveBeenCalledWith({ group_id: '15', user_id: '7' });
      // INSERT a mano con el grupo primero y el usuario después
      expect(mockGroupMembersRepository.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO "public"."GroupMembers"('),
        ['15', '7'],
      );
      // Devuelve la membresía buscándola con el id que devolvió el INSERT
      expect(mockGroupMembersRepository.findOne).toHaveBeenCalledWith({
        where: { id: '31' },
        relations: { group: true, user: true },
      });
      expect(result).toEqual(savedMember);
    });

    it('should throw NotFoundException when the group does not exist', async () => {
      // ARRANGE
      mockGroupRepository.findOneBy.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.create({ group_id: '99', user_id: '7' })).rejects.toThrow(
        new NotFoundException('Group with id 99 not found'),
      );
      // Se detuvo: ni buscó al usuario ni insertó
      expect(mockUserRepository.findOneBy).not.toHaveBeenCalled();
      expect(mockGroupMembersRepository.query).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when the user does not exist', async () => {
      // ARRANGE
      mockGroupRepository.findOneBy.mockResolvedValue(buildGroup({ id: '15' }));
      mockUserRepository.findOneBy.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.create({ group_id: '15', user_id: '99' })).rejects.toThrow(
        new NotFoundException('User with id 99 not found'),
      );
      expect(mockGroupMembersRepository.query).not.toHaveBeenCalled();
    });

    it('should throw ConflictException when the user is already a member', async () => {
      // ARRANGE
      mockGroupRepository.findOneBy.mockResolvedValue(buildGroup({ id: '15' }));
      mockUserRepository.findOneBy.mockResolvedValue(buildUser({ id: '7' }));
      mockGroupMembersRepository.findOneBy.mockResolvedValue(buildMember());

      // ACT + ASSERT
      await expect(service.create({ group_id: '15', user_id: '7' })).rejects.toThrow(
        new ConflictException('The user is already a member of this group'),
      );
      expect(mockGroupMembersRepository.query).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should list every membership when there are no filters', async () => {
      // ARRANGE
      const members = [buildMember({ id: '1' }), buildMember({ id: '2' })];
      mockGroupMembersRepository.find.mockResolvedValue(members);

      // ACT
      const result = await service.findAll();

      // ASSERT
      expect(result).toEqual(members);
      expect(mockGroupMembersRepository.find).toHaveBeenCalledWith({
        where: {},
        relations: { group: true, user: true },
        order: { joined_at: 'DESC' },
      });
    });

    it('should filter by group when only groupId is given', async () => {
      // ARRANGE
      mockGroupMembersRepository.find.mockResolvedValue([]);

      // ACT
      await service.findAll('15');

      // ASSERT
      expect(mockGroupMembersRepository.find).toHaveBeenCalledWith(expect.objectContaining({ where: { group_id: '15' } }));
    });

    it('should filter by user when only userId is given', async () => {
      // ARRANGE
      mockGroupMembersRepository.find.mockResolvedValue([]);

      // ACT
      await service.findAll(undefined, '7');

      // ASSERT
      expect(mockGroupMembersRepository.find).toHaveBeenCalledWith(expect.objectContaining({ where: { user_id: '7' } }));
    });

    it('should filter by group and user when both are given', async () => {
      // ARRANGE
      mockGroupMembersRepository.find.mockResolvedValue([]);

      // ACT
      await service.findAll('15', '7');

      // ASSERT
      expect(mockGroupMembersRepository.find).toHaveBeenCalledWith(
        expect.objectContaining({ where: { group_id: '15', user_id: '7' } }),
      );
    });
  });

  describe('findOne', () => {
    it('should return the membership with group and user when it exists', async () => {
      // ARRANGE
      const member = buildMember({ id: '31' });
      mockGroupMembersRepository.findOne.mockResolvedValue(member);

      // ACT
      const result = await service.findOne('31');

      // ASSERT
      expect(result).toEqual(member);
      expect(mockGroupMembersRepository.findOne).toHaveBeenCalledWith({
        where: { id: '31' },
        relations: { group: true, user: true },
      });
    });

    it('should throw NotFoundException when the membership does not exist', async () => {
      // ARRANGE
      mockGroupMembersRepository.findOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.findOne('99')).rejects.toThrow(new NotFoundException('Membership with id 99 not found'));
    });
  });

  describe('update', () => {
    it('should always throw BadRequestException because a membership cannot be edited', () => {
      // ACT + ASSERT (update no es async: lanza el error directamente)
      expect(() => service.update('31', {} as UpdateGroupMemberDto)).toThrow(
        new BadRequestException('A membership cannot be edited. Leave and join the group again if needed'),
      );
    });
  });

  describe('remove', () => {
    it('should remove the membership when the user leaves by themselves', async () => {
      // ARRANGE
      const member = buildMember({ id: '31', user_id: '7' });
      mockGroupMembersRepository.findOne.mockResolvedValue(member);
      mockGroupMembersRepository.remove.mockResolvedValue(member);

      // ACT
      const result = await service.remove('31', buildUser({ id: '7' }));

      // ASSERT
      expect(mockGroupMembersRepository.remove).toHaveBeenCalledWith(member);
      expect(result).toEqual(member);
    });

    it('should let a moderator remove the membership of another user', async () => {
      // ARRANGE
      const member = buildMember({ id: '31', user_id: '7' });
      mockGroupMembersRepository.findOne.mockResolvedValue(member);
      mockGroupMembersRepository.remove.mockResolvedValue(member);

      // ACT
      const result = await service.remove('31', buildModerator());

      // ASSERT
      expect(mockGroupMembersRepository.remove).toHaveBeenCalledWith(member);
      expect(result).toEqual(member);
    });

    it('should throw ForbiddenException when another user without moderation permission tries to remove it', async () => {
      // ARRANGE
      mockGroupMembersRepository.findOne.mockResolvedValue(buildMember({ id: '31', user_id: '7' }));
      const otherUser = buildUser({
        id: '8',
        role: { role_permissions: [{ permission: { code: 'delete_post' } }] },
      } as unknown as Partial<User>);

      // ACT + ASSERT
      await expect(service.remove('31', otherUser)).rejects.toThrow(
        new ForbiddenException('Only the owner can perform this action'),
      );
      expect(mockGroupMembersRepository.remove).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException when another user has no role loaded', async () => {
      // ARRANGE
      mockGroupMembersRepository.findOne.mockResolvedValue(buildMember({ id: '31', user_id: '7' }));

      // ACT + ASSERT
      await expect(service.remove('31', buildUser({ id: '8' }))).rejects.toThrow(ForbiddenException);
      expect(mockGroupMembersRepository.remove).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException and not remove when the membership does not exist', async () => {
      // ARRANGE
      mockGroupMembersRepository.findOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.remove('99', buildUser())).rejects.toThrow(NotFoundException);
      expect(mockGroupMembersRepository.remove).not.toHaveBeenCalled();
    });
  });
});