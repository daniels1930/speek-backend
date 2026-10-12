import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { Car, CarType } from '../../entities/car.entity';
import {
  ModificationPhotoType,
  ModificationPhotos,
} from '../../entities/modificationphotos.entity';
import {
  ModificationStatus,
  Modifications,
} from '../../entities/modifications.entity';
import { Permissions } from '../../entities/permissions.entity';
import { RolePermissions } from '../../entities/rolepermissions.entity';
import { Roles } from '../../entities/roles.entity';
import { User, UserStatus } from '../../entities/user.entity';
import { ModificationsService } from '../modifications/modifications.service';

import { CreateModificationPhotoDto } from './dto/create-modification-photo.dto';
import { ModificationPhotosService } from './modification-photos.service';

// Fábricas de datos de prueba: objetos completos y válidos, y cada test cambia solo lo que le importa
const buildPermission = (code: string): Permissions => ({
  id: '1',
  code,
  description: null,
  role_permissions: [],
});

const buildRolePermission = (code: string): RolePermissions => ({
  id: '1',
  role_id: '2',
  permission_id: '1',
  // El rol de la relación va sin permisos (role_permissions: []) para no crear un ciclo infinito
  role: {
    id: '2',
    created_at: new Date('2026-01-15T10:00:00Z'),
    role_name: 'user',
    users: [],
    role_permissions: [],
  },
  permission: buildPermission(code),
});

const buildRole = (overrides: Partial<Roles> = {}): Roles => ({
  id: '2',
  created_at: new Date('2026-01-15T10:00:00Z'),
  role_name: 'user',
  users: [],
  role_permissions: [buildRolePermission('create_post')],
  ...overrides,
});

const buildUser = (overrides: Partial<User> = {}): User => {
  const user: User = {
    id: '7',
    created_at: new Date('2026-01-15T10:00:00Z'),
    name: 'Juan Perez',
    username: 'juanito',
    email: 'juan@mail.com',
    picture: null,
    bio: null,
    role_id: '2',
    status: UserStatus.Active,
    token_version: 0,
    has_completed_onboarding: true,
    has_vehicle: true,
    password_hash: null,
    reset_password_token: null,
    reset_password_expires: null,
    show_email: false,
    show_vehicles: true,
    show_posts: true,
    show_groups: true,
    notify_questions: true,
    notify_follows: true,
    notify_comments: true,
    notify_likes: true,
    role: buildRole(),
    // Relación circular: el garage apunta de vuelta al mismo usuario (el getter evita armarlo dos veces)
    garage: {
      id: '3',
      created_at: new Date('2026-01-15T10:00:00Z'),
      user_id: '7',
      get user() {
        return user;
      },
      cars: [],
    },
    cars: [],
    questions: [],
    answers: [],
    groups_created: [],
    group_members: [],
    posts: [],
    likes: [],
    comments: [],
    following: [],
    followers: [],
    saved_posts: [],
    saved_cars: [],
    cart_items: [],
    orders: [],
    notifications: [],
    ...overrides,
  };
  return user;
};

// El carro 20 es del usuario 7
const buildCar = (overrides: Partial<Car> = {}): Car => ({
  id: '20',
  created_at: new Date('2026-02-01T10:00:00Z'),
  user_id: '7',
  garage_id: null,
  name: 'Civic',
  description: null,
  type: CarType.Carro,
  brand: 'Honda',
  model: 'Civic',
  generation: null,
  year: 2019,
  color: 'Red',
  motor: null,
  potence: null,
  transmission: null,
  traction: null,
  kilometraje: null,
  photo: null,
  is_principal: true,
  user: buildUser(),
  garage: null,
  photos: [],
  modifications: [],
  questions: [],
  posts: [],
  saved_cars: [],
  ...overrides,
});

const buildModification = (
  overrides: Partial<Modifications> = {},
): Modifications => ({
  id: '12',
  created_at: new Date('2026-03-01T10:00:00Z'),
  car_id: '20',
  modification_catalog_id: '4',
  name: 'Garrett GT28',
  brand: 'Garrett',
  install_date: '2026-03-01',
  description: null,
  price: '1000.00',
  status: ModificationStatus.Installed,
  product_id: null,
  car: buildCar(),
  modification_catalog: {
    id: '4',
    code: 'TURBO_KIT',
    name: 'Turbo kit',
    category: 'Engine',
    modifications: [],
  },
  product: null,
  photos: [],
  questions: [],
  ...overrides,
});

const buildPhoto = (
  overrides: Partial<ModificationPhotos> = {},
): ModificationPhotos => ({
  id: '40',
  modification_id: '12',
  photo_url: 'https://cdn.example.com/turbo-before.jpg',
  photo_type: ModificationPhotoType.Before,
  modification: buildModification(),
  ...overrides,
});

describe('ModificationPhotosService', () => {
  let service: ModificationPhotosService;
  const mockModificationPhotosRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    findOneBy: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };
  const mockModificationsService = {
    findOne: jest.fn(),
  };

  // Usuarios para las reglas de dueño / moderador
  const owner = buildUser({ id: '7' });
  const stranger = buildUser({ id: '15' });
  const moderator = buildUser({
    id: '1',
    role: buildRole({
      role_name: 'admin',
      role_permissions: [buildRolePermission('moderate_content')],
    }),
  });

  beforeEach(async () => {
    // Cleanup mocks
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ModificationPhotosService, // No está mockeado, es el servicio real que vamos a probar
        // Elementos que interactuan o usamos dentro del servicio pero no nos interesa probarlos
        {
          provide: getRepositoryToken(ModificationPhotos),
          useValue: mockModificationPhotosRepository,
        }, // Mock del repositorio de ModificationPhotos
        { provide: ModificationsService, useValue: mockModificationsService }, // Mock del modificationsService
      ],
    }).compile();

    service = module.get<ModificationPhotosService>(ModificationPhotosService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should add the photo to a modification of my car', async () => {
      // ARRANGE
      // modificationId 12 (no 1): valor "raro" para que un id quemado no pase por casualidad
      const photoInput: CreateModificationPhotoDto = {
        modificationId: 12,
        photo_url: 'https://cdn.example.com/turbo-after.jpg',
        photo_type: ModificationPhotoType.After,
      };
      const modification = buildModification({
        id: '12',
        car: buildCar({ user_id: '7' }),
      });
      const savedPhoto = buildPhoto({ id: '41' });
      mockModificationsService.findOne.mockResolvedValue(modification);
      // create devuelve lo que recibe, como hace TypeORM
      mockModificationPhotosRepository.create.mockImplementation(
        (data: Partial<ModificationPhotos>) => ({ ...data }),
      );
      mockModificationPhotosRepository.save.mockResolvedValue(savedPhoto);

      // ACT
      const result = await service.create(photoInput, owner);

      // ASSERT
      // 1. Buscó la modificación del DTO
      expect(mockModificationsService.findOne).toHaveBeenCalledWith(12);
      // 2. Construyó y guardó la foto ligada a esa modificación
      const expectedPhoto = {
        modificationId: 12,
        photo_url: 'https://cdn.example.com/turbo-after.jpg',
        photo_type: ModificationPhotoType.After,
        modification,
      };
      expect(mockModificationPhotosRepository.create).toHaveBeenCalledWith(
        expectedPhoto,
      );
      expect(mockModificationPhotosRepository.save).toHaveBeenCalledWith(
        expectedPhoto,
      );
      expect(result).toEqual(savedPhoto);
    });

    it('should throw ForbiddenException and not save when the car is not mine', async () => {
      // ARRANGE
      mockModificationsService.findOne.mockResolvedValue(
        buildModification({ car: buildCar({ user_id: '7' }) }),
      );

      // ACT + ASSERT
      await expect(
        service.create(
          { modificationId: 12, photo_url: 'https://cdn.example.com/a.jpg' },
          stranger,
        ),
      ).rejects.toThrow(ForbiddenException);
      expect(mockModificationPhotosRepository.create).not.toHaveBeenCalled();
      expect(mockModificationPhotosRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should return every photo with its modification', async () => {
      // ARRANGE
      const mockPhotos = [buildPhoto()];
      mockModificationPhotosRepository.find.mockResolvedValue(mockPhotos);

      // ACT
      const result = await service.findAll();

      // ASSERT
      expect(result).toEqual(mockPhotos);
      expect(mockModificationPhotosRepository.find).toHaveBeenCalledWith({
        relations: { modification: true },
      });
    });
  });

  describe('findByModification', () => {
    it('should return the photos of the modification ordered by id', async () => {
      // ARRANGE
      const mockPhotos = [buildPhoto({ id: '40' }), buildPhoto({ id: '41' })];
      mockModificationPhotosRepository.find.mockResolvedValue(mockPhotos);

      // ACT
      const result = await service.findByModification(12);

      // ASSERT
      expect(mockModificationPhotosRepository.find).toHaveBeenCalledWith({
        where: { modification: { id: '12' } },
        order: { id: 'ASC' },
      });
      expect(result).toEqual(mockPhotos);
    });
  });

  describe('findOne', () => {
    it('should return the photo searching the id as text', async () => {
      // ARRANGE
      const mockPhoto = buildPhoto({ id: '40' });
      mockModificationPhotosRepository.findOneBy.mockResolvedValue(mockPhoto);

      // ACT
      const result = await service.findOne(40);

      // ASSERT
      expect(mockModificationPhotosRepository.findOneBy).toHaveBeenCalledWith({
        id: '40',
      });
      expect(result).toEqual(mockPhoto);
    });

    it('should throw NotFoundException when the photo does not exist', async () => {
      // ARRANGE
      mockModificationPhotosRepository.findOneBy.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.findOne(99)).rejects.toThrow(
        new NotFoundException('ModificationPhoto with id 99 not found'),
      );
    });
  });

  describe('update', () => {
    it('should update my photo and return it', async () => {
      // ARRANGE
      const updatedPhoto = buildPhoto({
        id: '40',
        photo_type: ModificationPhotoType.After,
      });
      mockModificationPhotosRepository.findOne.mockResolvedValue(
        buildPhoto({
          modification: buildModification({ car: buildCar({ user_id: '7' }) }),
        }),
      );
      mockModificationPhotosRepository.findOneBy.mockResolvedValue(
        updatedPhoto,
      );

      // ACT
      const result = await service.update(
        40,
        { photo_type: ModificationPhotoType.After },
        owner,
      );

      // ASSERT
      // 1. Buscó al dueño: la foto con la modificación y su carro
      expect(mockModificationPhotosRepository.findOne).toHaveBeenCalledWith({
        where: { id: '40' },
        relations: { modification: { car: true } },
      });
      // 2. Actualizó y devolvió la foto actualizada
      expect(mockModificationPhotosRepository.update).toHaveBeenCalledWith(40, {
        photo_type: ModificationPhotoType.After,
      });
      expect(mockModificationPhotosRepository.findOneBy).toHaveBeenCalledWith({
        id: '40',
      });
      expect(result).toEqual(updatedPhoto);
    });

    it('should not update when the DTO is empty', async () => {
      // ARRANGE
      mockModificationPhotosRepository.findOne.mockResolvedValue(
        buildPhoto({
          modification: buildModification({ car: buildCar({ user_id: '7' }) }),
        }),
      );

      // ACT
      await service.update(40, {}, owner);

      // ASSERT
      // update() con un objeto vacío haría fallar a TypeORM
      expect(mockModificationPhotosRepository.update).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException and not update when the photo is not mine', async () => {
      // ARRANGE
      mockModificationPhotosRepository.findOne.mockResolvedValue(
        buildPhoto({
          modification: buildModification({ car: buildCar({ user_id: '7' }) }),
        }),
      );

      // ACT + ASSERT
      await expect(
        service.update(
          40,
          { photo_url: 'https://cdn.example.com/b.jpg' },
          stranger,
        ),
      ).rejects.toThrow(ForbiddenException);
      expect(mockModificationPhotosRepository.update).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException and not update when the photo does not exist', async () => {
      // ARRANGE
      mockModificationPhotosRepository.findOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(
        service.update(
          99,
          { photo_url: 'https://cdn.example.com/b.jpg' },
          owner,
        ),
      ).rejects.toThrow(
        new NotFoundException('ModificationPhoto with id 99 not found'),
      );
      expect(mockModificationPhotosRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should delete my photo', async () => {
      // ARRANGE
      mockModificationPhotosRepository.findOne.mockResolvedValue(
        buildPhoto({
          modification: buildModification({ car: buildCar({ user_id: '7' }) }),
        }),
      );

      // ACT
      const result = await service.remove(40, owner);

      // ASSERT
      expect(mockModificationPhotosRepository.delete).toHaveBeenCalledWith(40);
      expect(result).toEqual({ id: 40 });
    });

    it('should let a moderator delete a photo of another user', async () => {
      // ARRANGE
      mockModificationPhotosRepository.findOne.mockResolvedValue(
        buildPhoto({
          modification: buildModification({ car: buildCar({ user_id: '7' }) }),
        }),
      );

      // ACT
      await service.remove(40, moderator);

      // ASSERT
      expect(mockModificationPhotosRepository.delete).toHaveBeenCalledWith(40);
    });

    it('should throw ForbiddenException when I am neither owner nor moderator', async () => {
      // ARRANGE
      mockModificationPhotosRepository.findOne.mockResolvedValue(
        buildPhoto({
          modification: buildModification({ car: buildCar({ user_id: '7' }) }),
        }),
      );

      // ACT + ASSERT
      await expect(service.remove(40, stranger)).rejects.toThrow(
        ForbiddenException,
      );
      expect(mockModificationPhotosRepository.delete).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException when the user has no role loaded', async () => {
      // ARRANGE
      mockModificationPhotosRepository.findOne.mockResolvedValue(
        buildPhoto({
          modification: buildModification({ car: buildCar({ user_id: '7' }) }),
        }),
      );
      const userWithoutRole = buildUser({ id: '15', role: undefined });

      // ACT + ASSERT
      await expect(service.remove(40, userWithoutRole)).rejects.toThrow(
        ForbiddenException,
      );
      expect(mockModificationPhotosRepository.delete).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException and not delete when the photo does not exist', async () => {
      // ARRANGE
      mockModificationPhotosRepository.findOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.remove(99, owner)).rejects.toThrow(
        NotFoundException,
      );
      expect(mockModificationPhotosRepository.delete).not.toHaveBeenCalled();
    });
  });
});
