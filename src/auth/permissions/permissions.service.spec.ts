import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { Permissions } from '../../entities/permissions.entity';
import { RolePermissions } from '../../entities/rolepermissions.entity';

import { CreatePermissionDto } from './dto/create-permission.dto';
import { PermissionsService } from './permissions.service';

// Fábrica de datos de prueba: un permiso completo y válido, y cada test cambia solo lo que le importa
const buildPermission = (
  overrides: Partial<Permissions> = {},
): Permissions => ({
  id: '1',
  code: 'create_post',
  description: 'Create posts',
  role_permissions: [],
  ...overrides,
});

describe('PermissionsService', () => {
  let service: PermissionsService;
  // transaction recibe un callback: el "manager" es lo que ese callback usa para borrar
  const mockManager = {
    delete: jest.fn(),
  };
  const mockPermissionsRepository = {
    existsBy: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOneBy: jest.fn(),
    update: jest.fn(),
    manager: {
      transaction: jest.fn(),
    },
  };

  beforeEach(async () => {
    // Cleanup mocks
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PermissionsService, // No está mockeado, es el servicio real que vamos a probar
        // Elementos que interactuan o usamos dentro del servicio pero no nos interesa probarlos
        {
          provide: getRepositoryToken(Permissions),
          useValue: mockPermissionsRepository,
        }, // Mock del repositorio de Permissions
      ],
    }).compile();

    service = module.get<PermissionsService>(PermissionsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create the permission when the code is not taken', async () => {
      // ARRANGE
      const permissionInput: CreatePermissionDto = {
        code: 'suspend_user',
        description: 'Suspend accounts',
      };
      const savedPermission = buildPermission({
        id: '7',
        code: 'suspend_user',
        description: 'Suspend accounts',
      });
      mockPermissionsRepository.existsBy.mockResolvedValue(false);
      // create devuelve lo que recibe, como hace TypeORM
      mockPermissionsRepository.create.mockImplementation(
        (data: Partial<Permissions>) => ({ ...data }),
      );
      mockPermissionsRepository.save.mockResolvedValue(savedPermission);

      // ACT
      const permission = await service.create(permissionInput);

      // ASSERT
      // 1. Revisó que el código no estuviera usado
      expect(mockPermissionsRepository.existsBy).toHaveBeenCalledWith({
        code: 'suspend_user',
      });
      // 2. Construyó y guardó el permiso con los datos del DTO
      expect(mockPermissionsRepository.create).toHaveBeenCalledWith(
        permissionInput,
      );
      expect(mockPermissionsRepository.save).toHaveBeenCalledWith({
        code: 'suspend_user',
        description: 'Suspend accounts',
      });
      // 3. Devolvió lo guardado
      expect(permission).toEqual(savedPermission);
    });

    it('should throw ConflictException when the code already exists', async () => {
      // ARRANGE
      mockPermissionsRepository.existsBy.mockResolvedValue(true);

      // ACT + ASSERT
      await expect(service.create({ code: 'suspend_user' })).rejects.toThrow(
        ConflictException,
      );
      // Y no siguió: no creó ni guardó nada
      expect(mockPermissionsRepository.create).not.toHaveBeenCalled();
      expect(mockPermissionsRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should return all permissions ordered by code', async () => {
      // ARRANGE
      const mockPermissions = [
        buildPermission({ id: '1', code: 'create_post' }),
        buildPermission({ id: '2', code: 'delete_post' }),
      ];
      mockPermissionsRepository.find.mockResolvedValue(mockPermissions);

      // ACT
      const permissions = await service.findAll();

      // ASSERT
      expect(permissions).toEqual(mockPermissions);
      expect(mockPermissionsRepository.find).toHaveBeenCalledWith({
        order: { code: 'ASC' },
      });
    });
  });

  describe('findOne', () => {
    it('should return the permission when it exists', async () => {
      // ARRANGE
      const mockPermission = buildPermission({ id: '7' });
      mockPermissionsRepository.findOneBy.mockResolvedValue(mockPermission);

      // ACT
      const permission = await service.findOne('7');

      // ASSERT
      expect(permission).toEqual(mockPermission);
      expect(mockPermissionsRepository.findOneBy).toHaveBeenCalledWith({
        id: '7',
      });
    });

    it('should throw NotFoundException when the permission does not exist', async () => {
      // ARRANGE
      mockPermissionsRepository.findOneBy.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.findOne('99')).rejects.toThrow(
        new NotFoundException('Permission with id 99 not found'),
      );
    });
  });

  describe('update', () => {
    it('should update the permission when the new code is free', async () => {
      // ARRANGE
      const before = buildPermission({ id: '7', code: 'create_post' });
      const after = buildPermission({ id: '7', code: 'publish_post' });
      // findOneBy se llama 2 veces: 1ª para validar que existe, 2ª para devolver el actualizado
      mockPermissionsRepository.findOneBy
        .mockResolvedValueOnce(before)
        .mockResolvedValueOnce(after);
      mockPermissionsRepository.existsBy.mockResolvedValue(false);

      // ACT
      const result = await service.update('7', { code: 'publish_post' });

      // ASSERT
      expect(mockPermissionsRepository.existsBy).toHaveBeenCalledWith({
        code: 'publish_post',
      });
      expect(mockPermissionsRepository.update).toHaveBeenCalledWith('7', {
        code: 'publish_post',
      });
      expect(result).toEqual(after);
    });

    it('should not check duplicates when the code is the same as the current one', async () => {
      // ARRANGE
      mockPermissionsRepository.findOneBy.mockResolvedValue(
        buildPermission({ id: '7', code: 'create_post' }),
      );

      // ACT
      await service.update('7', {
        code: 'create_post',
        description: 'New description',
      });

      // ASSERT
      // Mismo código: no busca duplicados (chocaría consigo mismo), pero sí guarda los cambios
      expect(mockPermissionsRepository.existsBy).not.toHaveBeenCalled();
      expect(mockPermissionsRepository.update).toHaveBeenCalledWith('7', {
        code: 'create_post',
        description: 'New description',
      });
    });

    it('should update only the description without checking the code', async () => {
      // ARRANGE
      mockPermissionsRepository.findOneBy.mockResolvedValue(
        buildPermission({ id: '7' }),
      );

      // ACT
      await service.update('7', { description: 'New description' });

      // ASSERT
      expect(mockPermissionsRepository.existsBy).not.toHaveBeenCalled();
      expect(mockPermissionsRepository.update).toHaveBeenCalledWith('7', {
        description: 'New description',
      });
    });

    it('should not update when the DTO is empty', async () => {
      // ARRANGE
      const mockPermission = buildPermission({ id: '7' });
      mockPermissionsRepository.findOneBy.mockResolvedValue(mockPermission);

      // ACT
      const result = await service.update('7', {});

      // ASSERT
      expect(mockPermissionsRepository.update).not.toHaveBeenCalled();
      expect(result).toEqual(mockPermission);
    });

    it('should throw ConflictException when the new code is taken', async () => {
      // ARRANGE
      mockPermissionsRepository.findOneBy.mockResolvedValue(
        buildPermission({ id: '7', code: 'create_post' }),
      );
      mockPermissionsRepository.existsBy.mockResolvedValue(true);

      // ACT + ASSERT
      await expect(
        service.update('7', { code: 'delete_post' }),
      ).rejects.toThrow(ConflictException);
      expect(mockPermissionsRepository.update).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException and not update when the permission does not exist', async () => {
      // ARRANGE
      mockPermissionsRepository.findOneBy.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(
        service.update('99', { code: 'delete_post' }),
      ).rejects.toThrow(NotFoundException);
      expect(mockPermissionsRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should remove the permission from every role and then delete it', async () => {
      // ARRANGE
      mockPermissionsRepository.findOneBy.mockResolvedValue(
        buildPermission({ id: '7' }),
      );
      // La transacción ejecuta el callback con el manager mock
      mockPermissionsRepository.manager.transaction.mockImplementation(
        async (work: (manager: typeof mockManager) => Promise<void>) =>
          work(mockManager),
      );

      // ACT
      const result = await service.remove('7');

      // ASSERT
      // Primero se le quita a los roles (llave foránea) y después se borra el permiso
      expect(mockManager.delete).toHaveBeenNthCalledWith(1, RolePermissions, {
        permission_id: '7',
      });
      expect(mockManager.delete).toHaveBeenNthCalledWith(2, Permissions, {
        id: '7',
      });
      expect(result).toEqual({ id: '7' });
    });

    it('should throw NotFoundException and not delete when the permission does not exist', async () => {
      // ARRANGE
      mockPermissionsRepository.findOneBy.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.remove('99')).rejects.toThrow(NotFoundException);
      expect(
        mockPermissionsRepository.manager.transaction,
      ).not.toHaveBeenCalled();
    });
  });
});
