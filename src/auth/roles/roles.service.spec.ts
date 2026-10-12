import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { Roles } from '../../entities/roles.entity';
import { User } from '../../entities/user.entity';

import { CreateRoleDto } from './dto/create-role.dto';
import { RolesService } from './roles.service';

// Fábrica de datos de prueba: un rol completo y válido, y cada test cambia solo lo que le importa
const buildRole = (overrides: Partial<Roles> = {}): Roles => ({
  id: '1',
  created_at: new Date('2026-01-15T10:00:00Z'),
  role_name: 'user',
  users: [],
  role_permissions: [],
  ...overrides,
});

describe('RolesService', () => {
  let service: RolesService;
  // transaction recibe un callback: el "manager" es lo que ese callback usa para borrar
  const mockManager = {
    delete: jest.fn(),
  };
  const mockRolesRepository = {
    existsBy: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    manager: {
      transaction: jest.fn(),
    },
  };
  const mockUserRepository = {
    existsBy: jest.fn(),
  };

  beforeEach(async () => {
    // Cleanup mocks
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RolesService, // No está mockeado, es el servicio real que vamos a probar
        // Elementos que interactuan o usamos dentro del servicio pero no nos interesa probarlos
        { provide: getRepositoryToken(Roles), useValue: mockRolesRepository }, // Mock del repositorio de Roles
        { provide: getRepositoryToken(User), useValue: mockUserRepository }, // Mock del repositorio de User
      ],
    }).compile();

    service = module.get<RolesService>(RolesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create the role when the name is not taken', async () => {
      // ARRANGE
      const roleInput: CreateRoleDto = { role_name: 'moderator' };
      const savedRole = buildRole({ id: '7', role_name: 'moderator' });
      mockRolesRepository.existsBy.mockResolvedValue(false); // el nombre está libre
      // create devuelve lo que recibe, como hace TypeORM
      mockRolesRepository.create.mockImplementation((data: Partial<Roles>) => ({
        ...data,
      }));
      mockRolesRepository.save.mockResolvedValue(savedRole);

      // ACT
      const role = await service.create(roleInput);

      // ASSERT
      // 1. Revisó que no existiera un rol con ese nombre
      expect(mockRolesRepository.existsBy).toHaveBeenCalledWith({
        role_name: 'moderator',
      });
      // 2. Construyó y guardó el rol con los datos del DTO
      expect(mockRolesRepository.create).toHaveBeenCalledWith(roleInput);
      expect(mockRolesRepository.save).toHaveBeenCalledWith({
        role_name: 'moderator',
      });
      // 3. Devolvió lo guardado
      expect(role).toEqual(savedRole);
    });

    it('should throw ConflictException when a role with that name exists', async () => {
      // ARRANGE
      mockRolesRepository.existsBy.mockResolvedValue(true); // "ya existe moderator"

      // ACT + ASSERT
      await expect(service.create({ role_name: 'moderator' })).rejects.toThrow(
        ConflictException,
      );
      // Y no siguió: no creó ni guardó nada
      expect(mockRolesRepository.create).not.toHaveBeenCalled();
      expect(mockRolesRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should return all roles with their permissions ordered by id', async () => {
      // ARRANGE
      const mockRoles = [
        buildRole({ id: '1' }),
        buildRole({ id: '2', role_name: 'admin' }),
      ];
      mockRolesRepository.find.mockResolvedValue(mockRoles);

      // ACT
      const roles = await service.findAll();

      // ASSERT
      expect(roles).toEqual(mockRoles);
      expect(mockRolesRepository.find).toHaveBeenCalledWith({
        relations: { role_permissions: { permission: true } },
        order: { id: 'ASC' },
      });
    });
  });

  describe('findOne', () => {
    it('should return the role with its permissions when it exists', async () => {
      // ARRANGE
      const mockRole = buildRole({ id: '7', role_name: 'moderator' });
      mockRolesRepository.findOne.mockResolvedValue(mockRole);

      // ACT
      const role = await service.findOne('7');

      // ASSERT
      expect(role).toEqual(mockRole);
      expect(mockRolesRepository.findOne).toHaveBeenCalledWith({
        where: { id: '7' },
        relations: { role_permissions: { permission: true } },
      });
    });

    it('should throw NotFoundException when the role does not exist', async () => {
      // ARRANGE
      mockRolesRepository.findOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.findOne('99')).rejects.toThrow(
        new NotFoundException('Role with id 99 not found'),
      );
    });
  });

  describe('update', () => {
    it('should rename the role when the new name is free', async () => {
      // ARRANGE
      const before = buildRole({ id: '7', role_name: 'moderator' });
      const after = buildRole({ id: '7', role_name: 'editor' });
      // findOne se llama 2 veces: 1ª para validar que existe, 2ª para devolver el actualizado
      mockRolesRepository.findOne
        .mockResolvedValueOnce(before)
        .mockResolvedValueOnce(after);
      mockRolesRepository.existsBy.mockResolvedValue(false);

      // ACT
      const result = await service.update('7', { role_name: 'editor' });

      // ASSERT
      expect(mockRolesRepository.existsBy).toHaveBeenCalledWith({
        role_name: 'editor',
      });
      expect(mockRolesRepository.update).toHaveBeenCalledWith('7', {
        role_name: 'editor',
      });
      expect(result).toEqual(after);
    });

    it('should not update when the name is the same as the current one', async () => {
      // ARRANGE
      const mockRole = buildRole({ id: '7', role_name: 'moderator' });
      mockRolesRepository.findOne.mockResolvedValue(mockRole);

      // ACT
      const result = await service.update('7', { role_name: 'moderator' });

      // ASSERT
      // Mismo nombre: ni revisa duplicados (chocaría consigo mismo) ni actualiza
      expect(mockRolesRepository.existsBy).not.toHaveBeenCalled();
      expect(mockRolesRepository.update).not.toHaveBeenCalled();
      expect(result).toEqual(mockRole);
    });

    it('should not update when no name is sent', async () => {
      // ARRANGE
      mockRolesRepository.findOne.mockResolvedValue(buildRole({ id: '7' }));

      // ACT
      await service.update('7', {});

      // ASSERT
      expect(mockRolesRepository.existsBy).not.toHaveBeenCalled();
      expect(mockRolesRepository.update).not.toHaveBeenCalled();
    });

    it('should throw ConflictException when the new name is taken', async () => {
      // ARRANGE
      mockRolesRepository.findOne.mockResolvedValue(
        buildRole({ id: '7', role_name: 'moderator' }),
      );
      mockRolesRepository.existsBy.mockResolvedValue(true); // "editor" ya existe

      // ACT + ASSERT
      await expect(
        service.update('7', { role_name: 'editor' }),
      ).rejects.toThrow(ConflictException);
      expect(mockRolesRepository.update).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException and not update when the role does not exist', async () => {
      // ARRANGE
      mockRolesRepository.findOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(
        service.update('99', { role_name: 'editor' }),
      ).rejects.toThrow(NotFoundException);
      expect(mockRolesRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should delete the role and its permissions in a transaction', async () => {
      // ARRANGE
      mockRolesRepository.findOne.mockResolvedValue(buildRole({ id: '7' }));
      mockUserRepository.existsBy.mockResolvedValue(false); // ningún usuario tiene el rol
      // La transacción ejecuta el callback con el manager mock
      mockRolesRepository.manager.transaction.mockImplementation(
        async (work: (manager: typeof mockManager) => Promise<void>) =>
          work(mockManager),
      );

      // ACT
      const result = await service.remove('7');

      // ASSERT
      expect(mockUserRepository.existsBy).toHaveBeenCalledWith({
        role: { id: '7' },
      });
      // Primero los permisos del rol (llave foránea) y después el rol
      expect(mockManager.delete).toHaveBeenNthCalledWith(1, 'RolePermissions', {
        role_id: '7',
      });
      expect(mockManager.delete).toHaveBeenNthCalledWith(2, Roles, { id: '7' });
      expect(result).toEqual({ id: '7' });
    });

    it('should throw ConflictException when the role is assigned to users', async () => {
      // ARRANGE
      mockRolesRepository.findOne.mockResolvedValue(buildRole({ id: '7' }));
      mockUserRepository.existsBy.mockResolvedValue(true);

      // ACT + ASSERT
      await expect(service.remove('7')).rejects.toThrow(ConflictException);
      // No borró nada
      expect(mockRolesRepository.manager.transaction).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException and not delete when the role does not exist', async () => {
      // ARRANGE
      mockRolesRepository.findOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.remove('99')).rejects.toThrow(NotFoundException);
      expect(mockUserRepository.existsBy).not.toHaveBeenCalled();
      expect(mockRolesRepository.manager.transaction).not.toHaveBeenCalled();
    });
  });
});
