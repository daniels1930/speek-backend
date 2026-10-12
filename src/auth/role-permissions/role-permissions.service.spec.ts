import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { Permissions } from '../../entities/permissions.entity';
import { RolePermissions } from '../../entities/rolepermissions.entity';
import { Roles } from '../../entities/roles.entity';

import { CreateRolePermissionDto } from './dto/create-role-permission.dto';
import { RolePermissionsService } from './role-permissions.service';

// Fábricas de datos de prueba: objetos completos y válidos, y cada test cambia solo lo que le importa
const buildRole = (overrides: Partial<Roles> = {}): Roles => ({
  id: '7',
  created_at: new Date('2026-01-15T10:00:00Z'),
  role_name: 'moderator',
  users: [],
  role_permissions: [],
  ...overrides,
});

const buildPermission = (
  overrides: Partial<Permissions> = {},
): Permissions => ({
  id: '12',
  code: 'delete_post',
  description: 'Delete posts',
  role_permissions: [],
  ...overrides,
});

const buildRolePermission = (
  overrides: Partial<RolePermissions> = {},
): RolePermissions => ({
  id: '30',
  role_id: '7',
  permission_id: '12',
  role: buildRole(),
  permission: buildPermission(),
  ...overrides,
});

describe('RolePermissionsService', () => {
  let service: RolePermissionsService;
  const mockRolePermissionsRepository = {
    existsBy: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    delete: jest.fn(),
  };
  const mockRolesRepository = {
    existsBy: jest.fn(),
  };
  const mockPermissionsRepository = {
    existsBy: jest.fn(),
  };

  beforeEach(async () => {
    // Cleanup mocks
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RolePermissionsService, // No está mockeado, es el servicio real que vamos a probar
        // Elementos que interactuan o usamos dentro del servicio pero no nos interesa probarlos
        {
          provide: getRepositoryToken(RolePermissions),
          useValue: mockRolePermissionsRepository,
        }, // Mock del repositorio de RolePermissions
        { provide: getRepositoryToken(Roles), useValue: mockRolesRepository }, // Mock del repositorio de Roles
        {
          provide: getRepositoryToken(Permissions),
          useValue: mockPermissionsRepository,
        }, // Mock del repositorio de Permissions
      ],
    }).compile();

    service = module.get<RolePermissionsService>(RolePermissionsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    // role_id 7 y permission_id 12 (no 1): valores "raros" para que un id quemado no pase por casualidad
    const input: CreateRolePermissionDto = {
      role_id: '7',
      permission_id: '12',
    };

    it('should give the permission to the role and return it with its relations', async () => {
      // ARRANGE
      const created = buildRolePermission({ id: '30' });
      mockRolesRepository.existsBy.mockResolvedValue(true);
      mockPermissionsRepository.existsBy.mockResolvedValue(true);
      mockRolePermissionsRepository.existsBy.mockResolvedValue(false); // aún no lo tiene
      // create devuelve lo que recibe y save le asigna el id, como hace TypeORM
      mockRolePermissionsRepository.create.mockImplementation(
        (data: Partial<RolePermissions>) => ({ ...data }),
      );
      mockRolePermissionsRepository.save.mockImplementation(
        async (data: Partial<RolePermissions>) => ({ ...data, id: '30' }),
      );
      mockRolePermissionsRepository.findOne.mockResolvedValue(created);

      // ACT
      const result = await service.create(input);

      // ASSERT
      // 1. Validó que existan el rol y el permiso que vienen en el DTO
      expect(mockRolesRepository.existsBy).toHaveBeenCalledWith({ id: '7' });
      expect(mockPermissionsRepository.existsBy).toHaveBeenCalledWith({
        id: '12',
      });
      // 2. Validó que la combinación no estuviera repetida
      expect(mockRolePermissionsRepository.existsBy).toHaveBeenCalledWith({
        role_id: '7',
        permission_id: '12',
      });
      // 3. Guardó la combinación
      expect(mockRolePermissionsRepository.save).toHaveBeenCalledWith({
        role_id: '7',
        permission_id: '12',
      });
      // 4. Volvió a buscar lo guardado (por su id nuevo) para devolverlo con rol y permiso
      expect(mockRolePermissionsRepository.findOne).toHaveBeenCalledWith({
        where: { id: '30' },
        relations: { role: true, permission: true },
      });
      expect(result).toEqual(created);
    });

    it('should throw NotFoundException when the role does not exist', async () => {
      // ARRANGE
      mockRolesRepository.existsBy.mockResolvedValue(false);

      // ACT + ASSERT
      await expect(service.create(input)).rejects.toThrow(
        new NotFoundException('Role with id 7 not found'),
      );
      expect(mockPermissionsRepository.existsBy).not.toHaveBeenCalled();
      expect(mockRolePermissionsRepository.save).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when the permission does not exist', async () => {
      // ARRANGE
      mockRolesRepository.existsBy.mockResolvedValue(true);
      mockPermissionsRepository.existsBy.mockResolvedValue(false);

      // ACT + ASSERT
      await expect(service.create(input)).rejects.toThrow(
        new NotFoundException('Permission with id 12 not found'),
      );
      expect(mockRolePermissionsRepository.save).not.toHaveBeenCalled();
    });

    it('should throw ConflictException when the role already has the permission', async () => {
      // ARRANGE
      mockRolesRepository.existsBy.mockResolvedValue(true);
      mockPermissionsRepository.existsBy.mockResolvedValue(true);
      mockRolePermissionsRepository.existsBy.mockResolvedValue(true);

      // ACT + ASSERT
      await expect(service.create(input)).rejects.toThrow(ConflictException);
      expect(mockRolePermissionsRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should filter by role when roleId is sent', async () => {
      // ARRANGE
      const mockRolePermissions = [buildRolePermission()];
      mockRolePermissionsRepository.find.mockResolvedValue(mockRolePermissions);

      // ACT
      const result = await service.findAll('7');

      // ASSERT
      expect(result).toEqual(mockRolePermissions);
      expect(mockRolePermissionsRepository.find).toHaveBeenCalledWith({
        where: { role_id: '7' },
        relations: { role: true, permission: true },
        order: { id: 'ASC' },
      });
    });

    it('should return every relation when roleId is not sent', async () => {
      // ARRANGE
      mockRolePermissionsRepository.find.mockResolvedValue([]);

      // ACT
      await service.findAll();

      // ASSERT
      expect(mockRolePermissionsRepository.find).toHaveBeenCalledWith({
        where: {},
        relations: { role: true, permission: true },
        order: { id: 'ASC' },
      });
    });
  });

  describe('findOne', () => {
    it('should return the relation with its role and permission', async () => {
      // ARRANGE
      const mockRolePermission = buildRolePermission({ id: '30' });
      mockRolePermissionsRepository.findOne.mockResolvedValue(
        mockRolePermission,
      );

      // ACT
      const result = await service.findOne('30');

      // ASSERT
      expect(result).toEqual(mockRolePermission);
      expect(mockRolePermissionsRepository.findOne).toHaveBeenCalledWith({
        where: { id: '30' },
        relations: { role: true, permission: true },
      });
    });

    it('should throw NotFoundException when the relation does not exist', async () => {
      // ARRANGE
      mockRolePermissionsRepository.findOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.findOne('99')).rejects.toThrow(
        new NotFoundException('Role-permission relation with id 99 not found'),
      );
    });
  });

  describe('remove', () => {
    it('should remove the permission from the role and return its id', async () => {
      // ARRANGE
      mockRolePermissionsRepository.findOne.mockResolvedValue(
        buildRolePermission({ id: '30' }),
      );

      // ACT
      const result = await service.remove('30');

      // ASSERT
      expect(mockRolePermissionsRepository.delete).toHaveBeenCalledWith('30');
      expect(result).toEqual({ id: '30' });
    });

    it('should throw NotFoundException and not delete when the relation does not exist', async () => {
      // ARRANGE
      mockRolePermissionsRepository.findOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.remove('99')).rejects.toThrow(NotFoundException);
      expect(mockRolePermissionsRepository.delete).not.toHaveBeenCalled();
    });
  });
});
