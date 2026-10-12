import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, QueryFailedError } from 'typeorm';

import { Group } from '../../entities/group.entity';
import { GroupMembers } from '../../entities/groupmembers.entity';
import { User } from '../../entities/user.entity';

import { GroupService } from './group.service';

// Fábricas de datos de prueba: un objeto válido y cada test cambia solo lo que le importa.
// Se castea con "as" porque User tiene muchísimos campos y aquí solo importan unos pocos.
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
    description: 'Grupo de Mazda',
    creator_id: '7',
    photo: null,
    related_brand: 'Mazda',
    ...overrides,
  }) as Group;

// Usuario con permiso de moderar (admin) o sin ningún permiso
const buildModerator = (): User =>
  buildUser({
    id: '99',
    role: { role_permissions: [{ permission: { code: 'moderate_content' } }] },
  } as unknown as Partial<User>);

describe('GroupService', () => {
  let service: GroupService;

  const mockGroupRepository = {
    findOne: jest.fn(),
    preload: jest.fn(),
    save: jest.fn(),
    createQueryBuilder: jest.fn(),
  };
  const mockUserRepository = {
    findOneBy: jest.fn(),
  };
  // Lo que se usa dentro de dataSource.transaction(...)
  const mockManager = {
    query: jest.fn(),
    delete: jest.fn(),
    remove: jest.fn(),
  };
  const mockDataSource = {
    transaction: jest.fn(),
  };
  // Query builder falso: cada método devuelve el mismo objeto para poder encadenarlos
  const mockQueryBuilder = {
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    getMany: jest.fn(),
  };

  beforeEach(async () => {
    // Cleanup mocks
    jest.clearAllMocks();

    // La transacción falsa simplemente ejecuta el callback con el manager falso
    mockDataSource.transaction.mockImplementation((callback: (manager: typeof mockManager) => Promise<unknown>) =>
      callback(mockManager),
    );
    mockGroupRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GroupService, // No está mockeado, es el servicio real que vamos a probar
        // Elementos que usa el servicio pero que no nos interesa probar
        { provide: getRepositoryToken(Group), useValue: mockGroupRepository },
        { provide: getRepositoryToken(User), useValue: mockUserRepository },
        { provide: DataSource, useValue: mockDataSource },
      ],
    }).compile();

    service = module.get<GroupService>(GroupService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should insert the group and the creator as member inside a transaction', async () => {
      // ARRANGE
      const savedGroup = buildGroup({ id: '15' });
      mockUserRepository.findOneBy.mockResolvedValue(buildUser({ id: '7' }));
      mockManager.query.mockResolvedValueOnce([{ id: '15' }]).mockResolvedValueOnce([]);
      mockGroupRepository.findOne.mockResolvedValue(savedGroup);

      // ACT
      const result = await service.create({
        name: 'Mazda Club',
        description: 'Grupo de Mazda',
        creator_id: '7',
        photo: 'foto.png',
        related_brand: 'Mazda',
      });

      // ASSERT
      // 1. Validó que el creador exista
      expect(mockUserRepository.findOneBy).toHaveBeenCalledWith({ id: '7' });
      // 2. Hizo los dos INSERT a mano, en orden: primero el grupo y luego la membresía del creador
      expect(mockManager.query).toHaveBeenCalledTimes(2);
      expect(mockManager.query).toHaveBeenNthCalledWith(1, expect.stringContaining('INSERT INTO "public"."Group"('), [
        'Mazda Club',
        'Grupo de Mazda',
        '7',
        'foto.png',
        'Mazda',
      ]);
      // La membresía usa el id que devolvió el INSERT del grupo ('15') y el creador ('7')
      expect(mockManager.query).toHaveBeenNthCalledWith(
        2,
        expect.stringContaining('INSERT INTO "public"."GroupMembers"('),
        ['15', '7'],
      );
      // 3. Devolvió el grupo recién creado, buscándolo con el id nuevo
      expect(mockGroupRepository.findOne).toHaveBeenCalledWith({
        where: { id: '15' },
        relations: { creator: true },
      });
      expect(result).toEqual(savedGroup);
    });

    it('should send null for the optional fields that are not provided', async () => {
      // ARRANGE
      mockUserRepository.findOneBy.mockResolvedValue(buildUser({ id: '7' }));
      mockManager.query.mockResolvedValueOnce([{ id: '15' }]).mockResolvedValueOnce([]);
      mockGroupRepository.findOne.mockResolvedValue(buildGroup());

      // ACT
      await service.create({ name: 'Mazda Club', creator_id: '7' });

      // ASSERT
      expect(mockManager.query).toHaveBeenNthCalledWith(1, expect.any(String), ['Mazda Club', null, '7', null, null]);
    });

    it('should throw NotFoundException when the creator does not exist', async () => {
      // ARRANGE
      mockUserRepository.findOneBy.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.create({ name: 'Mazda Club', creator_id: '99' })).rejects.toThrow(
        new NotFoundException('User with id 99 not found'),
      );
      // No siguió: ni abrió la transacción ni insertó nada
      expect(mockDataSource.transaction).not.toHaveBeenCalled();
      expect(mockManager.query).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should list the groups with their creator ordered by newest, without filter when there is no search', async () => {
      // ARRANGE
      const groups = [buildGroup({ id: '1' }), buildGroup({ id: '2' })];
      mockQueryBuilder.getMany.mockResolvedValue(groups);

      // ACT
      const result = await service.findAll();

      // ASSERT
      expect(mockGroupRepository.createQueryBuilder).toHaveBeenCalledWith('group');
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith('group.creator', 'creator');
      expect(mockQueryBuilder.andWhere).not.toHaveBeenCalled();
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('group.created_at', 'DESC');
      expect(result).toEqual(groups);
    });

    it('should search by name, description and brand with the trimmed text', async () => {
      // ARRANGE
      mockQueryBuilder.getMany.mockResolvedValue([buildGroup()]);

      // ACT
      await service.findAll('  mazda  ');

      // ASSERT
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        '(group.name ILIKE :search OR group.description ILIKE :search OR group.related_brand ILIKE :search)',
        { search: '%mazda%' },
      );
    });

    it('should not filter when the search text is only spaces', async () => {
      // ARRANGE
      mockQueryBuilder.getMany.mockResolvedValue([]);

      // ACT
      await service.findAll('   ');

      // ASSERT
      expect(mockQueryBuilder.andWhere).not.toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should return the group with its creator when it exists', async () => {
      // ARRANGE
      const group = buildGroup({ id: '15' });
      mockGroupRepository.findOne.mockResolvedValue(group);

      // ACT
      const result = await service.findOne('15');

      // ASSERT
      expect(result).toEqual(group);
      expect(mockGroupRepository.findOne).toHaveBeenCalledWith({
        where: { id: '15' },
        relations: { creator: true },
      });
    });

    it('should throw NotFoundException when the group does not exist', async () => {
      // ARRANGE
      mockGroupRepository.findOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.findOne('99')).rejects.toThrow(new NotFoundException('Group with id 99 not found'));
    });
  });

  describe('update', () => {
    it('should update the group when the current user is the owner and return the updated one', async () => {
      // ARRANGE
      const before = buildGroup({ id: '15', creator_id: '7', name: 'Old name' });
      const preloaded = buildGroup({ id: '15', creator_id: '7', name: 'New name' });
      const after = buildGroup({ id: '15', creator_id: '7', name: 'New name' });
      // findOne se llama 2 veces: 1ª para validar al dueño, 2ª para devolver el grupo actualizado
      mockGroupRepository.findOne.mockResolvedValueOnce(before).mockResolvedValueOnce(after);
      mockGroupRepository.preload.mockResolvedValue(preloaded);
      mockGroupRepository.save.mockResolvedValue(preloaded);

      // ACT
      const result = await service.update('15', { name: 'New name' }, buildUser({ id: '7' }));

      // ASSERT
      expect(mockGroupRepository.preload).toHaveBeenCalledWith({ id: '15', name: 'New name' });
      expect(mockGroupRepository.save).toHaveBeenCalledWith(preloaded);
      expect(mockGroupRepository.findOne).toHaveBeenCalledTimes(2);
      expect(result).toEqual(after);
    });

    it('should throw ForbiddenException and not update when the user is not the owner', async () => {
      // ARRANGE
      mockGroupRepository.findOne.mockResolvedValue(buildGroup({ id: '15', creator_id: '7' }));

      // ACT + ASSERT
      await expect(service.update('15', { name: 'Hacked' }, buildUser({ id: '8' }))).rejects.toThrow(
        new ForbiddenException('Only the owner can perform this action'),
      );
      expect(mockGroupRepository.preload).not.toHaveBeenCalled();
      expect(mockGroupRepository.save).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when the group does not exist', async () => {
      // ARRANGE
      mockGroupRepository.findOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.update('99', { name: 'x' }, buildUser())).rejects.toThrow(NotFoundException);
      expect(mockGroupRepository.save).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException and not save when preload cannot find the group', async () => {
      // ARRANGE
      mockGroupRepository.findOne.mockResolvedValue(buildGroup({ id: '15', creator_id: '7' }));
      mockGroupRepository.preload.mockResolvedValue(undefined);

      // ACT + ASSERT
      await expect(service.update('15', { name: 'x' }, buildUser({ id: '7' }))).rejects.toThrow(
        new NotFoundException('Group with id 15 not found'),
      );
      expect(mockGroupRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should delete the members and then the group when the user is the owner', async () => {
      // ARRANGE
      const group = buildGroup({ id: '15', creator_id: '7' });
      mockGroupRepository.findOne.mockResolvedValue(group);
      mockManager.delete.mockResolvedValue({ affected: 3 });
      mockManager.remove.mockResolvedValue(group);

      // ACT
      const result = await service.remove('15', buildUser({ id: '7' }));

      // ASSERT
      expect(mockManager.delete).toHaveBeenCalledWith(GroupMembers, { group_id: '15' });
      expect(mockManager.remove).toHaveBeenCalledWith(group);
      // Primero se borran las membresías y después el grupo
      expect(mockManager.delete.mock.invocationCallOrder[0]).toBeLessThan(mockManager.remove.mock.invocationCallOrder[0]);
      expect(result).toEqual(group);
    });

    it('should let a moderator delete a group that is not theirs', async () => {
      // ARRANGE
      const group = buildGroup({ id: '15', creator_id: '7' });
      mockGroupRepository.findOne.mockResolvedValue(group);
      mockManager.delete.mockResolvedValue({ affected: 0 });
      mockManager.remove.mockResolvedValue(group);

      // ACT
      const result = await service.remove('15', buildModerator());

      // ASSERT
      expect(mockManager.remove).toHaveBeenCalledWith(group);
      expect(result).toEqual(group);
    });

    it('should throw ForbiddenException when the user is not the owner and has another permission', async () => {
      // ARRANGE
      mockGroupRepository.findOne.mockResolvedValue(buildGroup({ id: '15', creator_id: '7' }));
      const otherUser = buildUser({
        id: '8',
        role: { role_permissions: [{ permission: { code: 'delete_post' } }] },
      } as unknown as Partial<User>);

      // ACT + ASSERT
      await expect(service.remove('15', otherUser)).rejects.toThrow(
        new ForbiddenException('Only the owner can perform this action'),
      );
      expect(mockDataSource.transaction).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException when the user is not the owner and has no role loaded', async () => {
      // ARRANGE
      mockGroupRepository.findOne.mockResolvedValue(buildGroup({ id: '15', creator_id: '7' }));

      // ACT + ASSERT
      await expect(service.remove('15', buildUser({ id: '8' }))).rejects.toThrow(ForbiddenException);
      expect(mockDataSource.transaction).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when the group does not exist', async () => {
      // ARRANGE
      mockGroupRepository.findOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.remove('99', buildUser())).rejects.toThrow(NotFoundException);
      expect(mockDataSource.transaction).not.toHaveBeenCalled();
    });

    it('should throw ConflictException when the group still has posts (Postgres error 23503)', async () => {
      // ARRANGE
      mockGroupRepository.findOne.mockResolvedValue(buildGroup({ id: '15', creator_id: '7' }));
      mockManager.delete.mockResolvedValue({ affected: 1 });
      const fkError = new QueryFailedError('DELETE ...', [], Object.assign(new Error('fk violation'), { code: '23503' }));
      mockManager.remove.mockRejectedValue(fkError);

      // ACT + ASSERT
      await expect(service.remove('15', buildUser({ id: '7' }))).rejects.toThrow(
        new ConflictException('Cannot delete this group because it still has associated posts'),
      );
    });

    it('should rethrow a QueryFailedError that is not a foreign key violation', async () => {
      // ARRANGE
      mockGroupRepository.findOne.mockResolvedValue(buildGroup({ id: '15', creator_id: '7' }));
      mockManager.delete.mockResolvedValue({ affected: 1 });
      const otherError = new QueryFailedError('DELETE ...', [], Object.assign(new Error('other'), { code: '99999' }));
      mockManager.remove.mockRejectedValue(otherError);

      // ACT + ASSERT
      await expect(service.remove('15', buildUser({ id: '7' }))).rejects.toBe(otherError);
    });

    it('should rethrow any error that is not a QueryFailedError', async () => {
      // ARRANGE
      mockGroupRepository.findOne.mockResolvedValue(buildGroup({ id: '15', creator_id: '7' }));
      const unknownError = new Error('connection lost');
      mockManager.delete.mockRejectedValue(unknownError);

      // ACT + ASSERT
      await expect(service.remove('15', buildUser({ id: '7' }))).rejects.toBe(unknownError);
    });
  });
});
