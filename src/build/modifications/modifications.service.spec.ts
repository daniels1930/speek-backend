import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ILike } from 'typeorm';

import { Car, CarType } from '../../entities/car.entity';
import { ModificationCatalog } from '../../entities/modificationcatalog.entity';
import {
  ModificationStatus,
  Modifications,
} from '../../entities/modifications.entity';
import { Permissions } from '../../entities/permissions.entity';
import { Product, ProductVehicleType } from '../../entities/product.entity';
import { ProductCategory } from '../../entities/productcategory.entity';
import { Question } from '../../entities/question.entity';
import { RolePermissions } from '../../entities/rolepermissions.entity';
import { Roles } from '../../entities/roles.entity';
import { User, UserStatus } from '../../entities/user.entity';
import { CarService } from '../../vehicles/car/car.service';
import { ModificationCatalogService } from '../modification-catalog/modification-catalog.service';

import { CreateModificationDto } from './dto/create-modification.dto';
import { CreateModificationFromProductDto } from './dto/create-modification-from-product.dto';
import { ModificationsService } from './modifications.service';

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

const buildCatalog = (
  overrides: Partial<ModificationCatalog> = {},
): ModificationCatalog => ({
  id: '4',
  code: 'TURBO_KIT',
  name: 'Turbo kit',
  category: 'Engine',
  modifications: [],
  ...overrides,
});

const buildProductCategory = (
  overrides: Partial<ProductCategory> = {},
): ProductCategory => ({
  id: '3',
  name: 'Exhaust',
  products: [],
  ...overrides,
});

const buildProduct = (overrides: Partial<Product> = {}): Product => ({
  id: '30',
  created_at: new Date('2026-01-10T10:00:00Z'),
  name: 'HKS Hi-Power exhaust',
  description: 'Stainless steel cat-back exhaust',
  price: '2500.00',
  photo: null,
  vehicle_type: ProductVehicleType.Carro,
  category_id: '3',
  category: buildProductCategory(),
  photos: [],
  cart_items: [],
  order_items: [],
  modifications: [],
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
  install_date: null,
  description: null,
  price: '1000.00',
  status: ModificationStatus.Planned,
  product_id: null,
  car: buildCar(),
  modification_catalog: buildCatalog(),
  product: null,
  photos: [],
  questions: [],
  ...overrides,
});

describe('ModificationsService', () => {
  let service: ModificationsService;
  const mockModificationsRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    findOneBy: jest.fn(),
    delete: jest.fn(),
  };
  const mockProductRepository = {
    findOne: jest.fn(),
  };
  const mockQuestionRepository = {
    update: jest.fn(),
  };
  const mockModificationCatalogRepository = {
    findOne: jest.fn(),
  };
  const mockCarService = {
    findOne: jest.fn(),
  };
  const mockModificationCatalogService = {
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
        ModificationsService, // No está mockeado, es el servicio real que vamos a probar
        // Elementos que interactuan o usamos dentro del servicio pero no nos interesa probarlos
        {
          provide: getRepositoryToken(Modifications),
          useValue: mockModificationsRepository,
        }, // Mock del repositorio de Modifications
        {
          provide: getRepositoryToken(Product),
          useValue: mockProductRepository,
        }, // Mock del repositorio de Product
        {
          provide: getRepositoryToken(Question),
          useValue: mockQuestionRepository,
        }, // Mock del repositorio de Question
        {
          provide: getRepositoryToken(ModificationCatalog),
          useValue: mockModificationCatalogRepository,
        }, // Mock del repositorio de ModificationCatalog
        { provide: CarService, useValue: mockCarService }, // Mock del carService
        {
          provide: ModificationCatalogService,
          useValue: mockModificationCatalogService,
        }, // Mock del modificationCatalogService
      ],
    }).compile();

    service = module.get<ModificationsService>(ModificationsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should add the modification to the build of my car with the price as text', async () => {
      // ARRANGE
      // carId 20 y catálogo 4: valores "raros" para que un id quemado no pase por casualidad
      const modificationInput: CreateModificationDto = {
        carId: 20,
        modificationCatalogId: 4,
        name: 'Garrett GT28',
        brand: 'Garrett',
        install_date: '2026-03-01',
        description: 'Ball bearing turbo',
        price: 1500,
        status: ModificationStatus.Installed,
      };
      const car = buildCar({ id: '20', user_id: '7' });
      const catalog = buildCatalog({ id: '4' });
      const savedModification = buildModification({ id: '12' });
      mockCarService.findOne.mockResolvedValue(car);
      mockModificationCatalogService.findOne.mockResolvedValue(catalog);
      // create devuelve lo que recibe, como hace TypeORM
      mockModificationsRepository.create.mockImplementation(
        (data: Partial<Modifications>) => ({ ...data }),
      );
      mockModificationsRepository.save.mockResolvedValue(savedModification);

      // ACT
      const result = await service.create(modificationInput, owner);

      // ASSERT
      // 1. Buscó el carro y el tipo de catálogo del DTO
      expect(mockCarService.findOne).toHaveBeenCalledWith(20);
      expect(mockModificationCatalogService.findOne).toHaveBeenCalledWith(4);
      // 2. Construyó y guardó la modificación con el precio como texto, el carro y el catálogo
      const expectedModification = {
        ...modificationInput,
        name: 'Garrett GT28',
        price: '1500',
        car,
        modification_catalog: catalog,
      };
      expect(mockModificationsRepository.create).toHaveBeenCalledWith(
        expectedModification,
      );
      expect(mockModificationsRepository.save).toHaveBeenCalledWith(
        expectedModification,
      );
      expect(result).toEqual(savedModification);
    });

    it('should use the catalog name and no price when they are not sent', async () => {
      // ARRANGE
      const modificationInput: CreateModificationDto = {
        carId: 20,
        modificationCatalogId: 4,
        status: ModificationStatus.Planned,
      };
      mockCarService.findOne.mockResolvedValue(buildCar({ user_id: '7' }));
      mockModificationCatalogService.findOne.mockResolvedValue(
        buildCatalog({ id: '4', name: 'Turbo kit' }),
      );
      mockModificationsRepository.create.mockImplementation(
        (data: Partial<Modifications>) => ({ ...data }),
      );

      // ACT
      await service.create(modificationInput, owner);

      // ASSERT
      const [created] = mockModificationsRepository.create.mock.calls[0] as [
        Partial<Modifications>,
      ];
      expect(created.name).toBe('Turbo kit'); // el nombre del catálogo
      expect(created.price).toBeUndefined();
    });

    it('should throw ForbiddenException when the car is not mine', async () => {
      // ARRANGE
      mockCarService.findOne.mockResolvedValue(buildCar({ user_id: '7' }));

      // ACT + ASSERT
      await expect(
        service.create(
          {
            carId: 20,
            modificationCatalogId: 4,
            status: ModificationStatus.Planned,
          },
          stranger,
        ),
      ).rejects.toThrow(ForbiddenException);
      // Se detuvo: no buscó el catálogo ni guardó
      expect(mockModificationCatalogService.findOne).not.toHaveBeenCalled();
      expect(mockModificationsRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('createFromProduct', () => {
    const fromProductInput: CreateModificationFromProductDto = {
      carId: 20,
      productId: 30,
      brand: 'HKS',
    };

    it('should add the product with its data as a planned modification', async () => {
      // ARRANGE
      const car = buildCar({ id: '20', user_id: '7' });
      const product = buildProduct({ id: '30' });
      const catalog = buildCatalog({ id: '9', category: 'Exhaust' });
      mockCarService.findOne.mockResolvedValue(car);
      mockProductRepository.findOne.mockResolvedValue(product);
      mockModificationCatalogService.findOne.mockResolvedValue(catalog);
      mockModificationsRepository.create.mockImplementation(
        (data: Partial<Modifications>) => ({ ...data }),
      );

      // ACT
      await service.createFromProduct(
        { ...fromProductInput, modificationCatalogId: 9 },
        owner,
      );

      // ASSERT
      // 1. Buscó el producto (id como texto) con su categoría
      expect(mockProductRepository.findOne).toHaveBeenCalledWith({
        where: { id: '30' },
        relations: { category: true },
      });
      // 2. Usó el catálogo que vino en el DTO (no lo dedujo)
      expect(mockModificationCatalogService.findOne).toHaveBeenCalledWith(9);
      expect(mockModificationCatalogRepository.findOne).not.toHaveBeenCalled();
      // 3. Nombre, descripción y precio salen del producto; siempre queda "planned"
      const expectedModification = {
        name: 'HKS Hi-Power exhaust',
        brand: 'HKS',
        description: 'Stainless steel cat-back exhaust',
        price: '2500.00',
        status: ModificationStatus.Planned,
        car,
        modification_catalog: catalog,
        product,
      };
      expect(mockModificationsRepository.create).toHaveBeenCalledWith(
        expectedModification,
      );
      expect(mockModificationsRepository.save).toHaveBeenCalledWith(
        expectedModification,
      );
    });

    it('should take a catalog item of the same category as the product', async () => {
      // ARRANGE
      const exhaustCatalog = buildCatalog({ id: '9', category: 'Exhaust' });
      mockCarService.findOne.mockResolvedValue(buildCar({ user_id: '7' }));
      mockProductRepository.findOne.mockResolvedValue(
        buildProduct({ category: buildProductCategory({ name: 'Exhaust' }) }),
      );
      mockModificationCatalogRepository.findOne.mockResolvedValue(
        exhaustCatalog,
      );
      mockModificationsRepository.create.mockImplementation(
        (data: Partial<Modifications>) => ({ ...data }),
      );

      // ACT
      await service.createFromProduct(fromProductInput, owner);

      // ASSERT
      expect(mockModificationCatalogRepository.findOne).toHaveBeenCalledTimes(
        1,
      );
      expect(mockModificationCatalogRepository.findOne).toHaveBeenCalledWith({
        where: { category: ILike('Exhaust') },
        order: { id: 'ASC' },
      });
      expect(mockModificationsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ modification_catalog: exhaustCatalog }),
      );
    });

    it('should map the Accessories shop category to Other', async () => {
      // ARRANGE
      mockCarService.findOne.mockResolvedValue(buildCar({ user_id: '7' }));
      mockProductRepository.findOne.mockResolvedValue(
        buildProduct({
          category: buildProductCategory({ name: 'Accessories' }),
        }),
      );
      mockModificationCatalogRepository.findOne.mockResolvedValue(
        buildCatalog({ category: 'Other' }),
      );

      // ACT
      await service.createFromProduct(fromProductInput, owner);

      // ASSERT
      expect(mockModificationCatalogRepository.findOne).toHaveBeenCalledWith({
        where: { category: ILike('Other') },
        order: { id: 'ASC' },
      });
    });

    it('should use Other when the product has no category', async () => {
      // ARRANGE
      mockCarService.findOne.mockResolvedValue(buildCar({ user_id: '7' }));
      mockProductRepository.findOne.mockResolvedValue(
        buildProduct({ category_id: null, category: null }),
      );
      mockModificationCatalogRepository.findOne.mockResolvedValue(
        buildCatalog({ category: 'Other' }),
      );

      // ACT
      await service.createFromProduct(fromProductInput, owner);

      // ASSERT
      expect(mockModificationCatalogRepository.findOne).toHaveBeenCalledWith({
        where: { category: ILike('Other') },
        order: { id: 'ASC' },
      });
    });

    it('should fall back to an Other catalog item when the category has none', async () => {
      // ARRANGE
      const otherCatalog = buildCatalog({ id: '15', category: 'Other' });
      mockCarService.findOne.mockResolvedValue(buildCar({ user_id: '7' }));
      mockProductRepository.findOne.mockResolvedValue(
        buildProduct({ category: buildProductCategory({ name: 'Lighting' }) }),
      );
      // 1ª búsqueda (Lighting) sin resultado, 2ª (Other) sí
      mockModificationCatalogRepository.findOne
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(otherCatalog);
      mockModificationsRepository.create.mockImplementation(
        (data: Partial<Modifications>) => ({ ...data }),
      );

      // ACT
      await service.createFromProduct(fromProductInput, owner);

      // ASSERT
      expect(mockModificationCatalogRepository.findOne).toHaveBeenNthCalledWith(
        1,
        { where: { category: ILike('Lighting') }, order: { id: 'ASC' } },
      );
      expect(mockModificationCatalogRepository.findOne).toHaveBeenNthCalledWith(
        2,
        { where: { category: 'Other' }, order: { id: 'ASC' } },
      );
      expect(mockModificationsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ modification_catalog: otherCatalog }),
      );
    });

    it('should throw NotFoundException when there is no catalog item at all', async () => {
      // ARRANGE
      mockCarService.findOne.mockResolvedValue(buildCar({ user_id: '7' }));
      mockProductRepository.findOne.mockResolvedValue(buildProduct());
      mockModificationCatalogRepository.findOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(
        service.createFromProduct(fromProductInput, owner),
      ).rejects.toThrow(
        new NotFoundException(
          'There is no modification catalog item for this product category',
        ),
      );
      expect(mockModificationsRepository.save).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when the product does not exist', async () => {
      // ARRANGE
      mockCarService.findOne.mockResolvedValue(buildCar({ user_id: '7' }));
      mockProductRepository.findOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(
        service.createFromProduct(fromProductInput, owner),
      ).rejects.toThrow(new NotFoundException('Product not found'));
      expect(mockModificationsRepository.save).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException when the car is not mine', async () => {
      // ARRANGE
      mockCarService.findOne.mockResolvedValue(buildCar({ user_id: '7' }));

      // ACT + ASSERT
      await expect(
        service.createFromProduct(fromProductInput, stranger),
      ).rejects.toThrow(ForbiddenException);
      expect(mockProductRepository.findOne).not.toHaveBeenCalled();
      expect(mockModificationsRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should return every modification with its car and catalog item', async () => {
      // ARRANGE
      const mockModifications = [buildModification()];
      mockModificationsRepository.find.mockResolvedValue(mockModifications);

      // ACT
      const result = await service.findAll();

      // ASSERT
      expect(result).toEqual(mockModifications);
      expect(mockModificationsRepository.find).toHaveBeenCalledWith({
        relations: { car: true, modification_catalog: true },
      });
    });
  });

  describe('findOne', () => {
    it('should return the modification with all its relations', async () => {
      // ARRANGE
      const mockModification = buildModification({ id: '12' });
      mockModificationsRepository.findOne.mockResolvedValue(mockModification);

      // ACT
      const result = await service.findOne(12);

      // ASSERT
      expect(mockModificationsRepository.findOne).toHaveBeenCalledWith({
        where: { id: '12' },
        relations: {
          car: true,
          modification_catalog: true,
          product: true,
          photos: true,
        },
      });
      expect(result).toEqual(mockModification);
    });

    it('should throw NotFoundException when the modification does not exist', async () => {
      // ARRANGE
      mockModificationsRepository.findOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.findOne(99)).rejects.toThrow(
        new NotFoundException('Modification with id 99 not found'),
      );
    });
  });

  describe('findByCarAndStatus', () => {
    it('should return the modifications of the car with that status', async () => {
      // ARRANGE
      const mockModifications = [buildModification()];
      mockCarService.findOne.mockResolvedValue(buildCar({ id: '20' }));
      mockModificationsRepository.find.mockResolvedValue(mockModifications);

      // ACT
      const result = await service.findByCarAndStatus(
        20,
        ModificationStatus.Installed,
      );

      // ASSERT
      expect(mockCarService.findOne).toHaveBeenCalledWith(20);
      expect(mockModificationsRepository.find).toHaveBeenCalledWith({
        where: { car: { id: '20' }, status: ModificationStatus.Installed },
        relations: { modification_catalog: true, photos: true },
        order: { install_date: 'ASC', created_at: 'ASC' },
      });
      expect(result).toEqual(mockModifications);
    });

    it('should not search when the car does not exist', async () => {
      // ARRANGE
      mockCarService.findOne.mockRejectedValue(
        new NotFoundException('Car with id 99 not found'),
      );

      // ACT + ASSERT
      await expect(
        service.findByCarAndStatus(99, ModificationStatus.Planned),
      ).rejects.toThrow(NotFoundException);
      expect(mockModificationsRepository.find).not.toHaveBeenCalled();
    });
  });

  describe('findHistory', () => {
    it('should return every modification of the car in chronological order', async () => {
      // ARRANGE
      mockCarService.findOne.mockResolvedValue(buildCar({ id: '20' }));
      mockModificationsRepository.find.mockResolvedValue([]);

      // ACT
      await service.findHistory(20);

      // ASSERT
      // Sin filtrar por estado: instaladas y planeadas
      expect(mockModificationsRepository.find).toHaveBeenCalledWith({
        where: { car: { id: '20' } },
        relations: { modification_catalog: true, photos: true },
        order: { install_date: 'ASC', created_at: 'ASC' },
      });
    });

    it('should not search when the car does not exist', async () => {
      // ARRANGE
      mockCarService.findOne.mockRejectedValue(
        new NotFoundException('Car with id 99 not found'),
      );

      // ACT + ASSERT
      await expect(service.findHistory(99)).rejects.toThrow(NotFoundException);
      expect(mockModificationsRepository.find).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('should change the catalog item and save the new price as text', async () => {
      // ARRANGE
      const storedModification = buildModification({
        id: '12',
        price: '1000.00',
      });
      const newCatalog = buildCatalog({ id: '9', name: 'Big turbo kit' });
      mockModificationsRepository.findOne.mockResolvedValue(
        buildModification({ car: buildCar({ user_id: '7' }) }),
      );
      mockModificationsRepository.findOneBy.mockResolvedValue(
        storedModification,
      );
      mockModificationCatalogService.findOne.mockResolvedValue(newCatalog);

      // ACT
      await service.update(
        12,
        { name: 'Garrett GT35', price: 1800, modificationCatalogId: 9 },
        owner,
      );

      // ASSERT
      expect(mockModificationsRepository.findOneBy).toHaveBeenCalledWith({
        id: '12',
      });
      expect(mockModificationCatalogService.findOne).toHaveBeenCalledWith(9);
      // Guardó lo que había + los cambios, con el catálogo nuevo y el precio como texto
      expect(mockModificationsRepository.save).toHaveBeenCalledWith({
        ...storedModification,
        modification_catalog: newCatalog,
        name: 'Garrett GT35',
        modificationCatalogId: 9,
        price: '1800',
      });
    });

    it('should keep the current price and catalog item when they are not sent', async () => {
      // ARRANGE
      // id 33 (distinto al de las otras pruebas) para que un id quemado no pase por casualidad
      const storedModification = buildModification({
        id: '33',
        price: '1000.00',
      });
      mockModificationsRepository.findOne.mockResolvedValue(
        buildModification({ id: '33', car: buildCar({ user_id: '7' }) }),
      );
      mockModificationsRepository.findOneBy.mockResolvedValue(
        storedModification,
      );

      // ACT
      await service.update(33, { description: 'Now with intercooler' }, owner);

      // ASSERT
      expect(mockModificationsRepository.findOneBy).toHaveBeenCalledWith({
        id: '33',
      });
      expect(mockModificationCatalogService.findOne).not.toHaveBeenCalled();
      expect(mockModificationsRepository.save).toHaveBeenCalledWith({
        ...storedModification,
        description: 'Now with intercooler',
        price: '1000.00',
      });
    });

    it('should throw ForbiddenException and not save when the car is not mine', async () => {
      // ARRANGE
      mockModificationsRepository.findOne.mockResolvedValue(
        buildModification({ car: buildCar({ user_id: '7' }) }),
      );

      // ACT + ASSERT
      await expect(
        service.update(12, { name: 'Garrett GT35' }, stranger),
      ).rejects.toThrow(ForbiddenException);
      expect(mockModificationsRepository.findOneBy).not.toHaveBeenCalled();
      expect(mockModificationsRepository.save).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when the modification does not exist', async () => {
      // ARRANGE
      mockModificationsRepository.findOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(
        service.update(99, { name: 'Garrett GT35' }, owner),
      ).rejects.toThrow(NotFoundException);
      expect(mockModificationsRepository.save).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when the second lookup finds nothing', async () => {
      // ARRANGE
      mockModificationsRepository.findOne.mockResolvedValue(
        buildModification({ car: buildCar({ user_id: '7' }) }),
      );
      mockModificationsRepository.findOneBy.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(
        service.update(12, { name: 'Garrett GT35' }, owner),
      ).rejects.toThrow(new NotFoundException('Modification not found'));
      expect(mockModificationsRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('install', () => {
    beforeEach(() => {
      // Fecha fija para poder verificar la fecha de instalación de "hoy"
      jest.useFakeTimers({
        now: new Date('2026-10-11T15:00:00.000Z'),
        doNotFake: ['nextTick'],
      });
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should mark it as installed with today as the install date', async () => {
      // ARRANGE
      const storedModification = buildModification({
        id: '12',
        status: ModificationStatus.Planned,
        install_date: null,
      });
      mockModificationsRepository.findOne.mockResolvedValue(
        buildModification({ car: buildCar({ user_id: '7' }) }),
      );
      mockModificationsRepository.findOneBy.mockResolvedValue(
        storedModification,
      );
      mockModificationsRepository.save.mockImplementation(
        async (data: Modifications) => data,
      );

      // ACT
      const result = await service.install(12, owner);

      // ASSERT
      expect(mockModificationsRepository.findOneBy).toHaveBeenCalledWith({
        id: '12',
      });
      expect(mockModificationsRepository.save).toHaveBeenCalledWith({
        ...storedModification,
        status: ModificationStatus.Installed,
        install_date: '2026-10-11',
      });
      expect(result.status).toBe(ModificationStatus.Installed);
    });

    it('should keep the install date when it already has one', async () => {
      // ARRANGE
      mockModificationsRepository.findOne.mockResolvedValue(
        buildModification({ car: buildCar({ user_id: '7' }) }),
      );
      mockModificationsRepository.findOneBy.mockResolvedValue(
        buildModification({
          id: '33',
          status: ModificationStatus.Planned,
          install_date: '2026-03-01',
        }),
      );

      // ACT
      // id 33 (distinto al de las otras pruebas) para que un id quemado no pase por casualidad
      await service.install(33, owner);

      // ASSERT
      expect(mockModificationsRepository.findOneBy).toHaveBeenCalledWith({
        id: '33',
      });
      expect(mockModificationsRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          status: ModificationStatus.Installed,
          install_date: '2026-03-01',
        }),
      );
    });

    it('should throw ConflictException when it is already installed', async () => {
      // ARRANGE
      mockModificationsRepository.findOne.mockResolvedValue(
        buildModification({ car: buildCar({ user_id: '7' }) }),
      );
      mockModificationsRepository.findOneBy.mockResolvedValue(
        buildModification({ status: ModificationStatus.Installed }),
      );

      // ACT + ASSERT
      await expect(service.install(12, owner)).rejects.toThrow(
        ConflictException,
      );
      expect(mockModificationsRepository.save).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException and not save when the car is not mine', async () => {
      // ARRANGE
      mockModificationsRepository.findOne.mockResolvedValue(
        buildModification({ car: buildCar({ user_id: '7' }) }),
      );

      // ACT + ASSERT
      await expect(service.install(12, stranger)).rejects.toThrow(
        ForbiddenException,
      );
      expect(mockModificationsRepository.save).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when the second lookup finds nothing', async () => {
      // ARRANGE
      mockModificationsRepository.findOne.mockResolvedValue(
        buildModification({ car: buildCar({ user_id: '7' }) }),
      );
      mockModificationsRepository.findOneBy.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.install(12, owner)).rejects.toThrow(
        new NotFoundException('Modification not found'),
      );
      expect(mockModificationsRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should unlink its questions and then delete it when I am the owner', async () => {
      // ARRANGE
      mockModificationsRepository.findOne.mockResolvedValue(
        buildModification({ car: buildCar({ user_id: '7' }) }),
      );
      mockModificationsRepository.delete.mockResolvedValue({ affected: 1 });

      // ACT
      const result = await service.remove(12, owner);

      // ASSERT
      // Las preguntas siguen siendo del carro: solo se desvinculan de la modificación
      expect(mockQuestionRepository.update).toHaveBeenCalledWith(
        { modification_id: '12' },
        { modification_id: null },
      );
      expect(mockModificationsRepository.delete).toHaveBeenCalledWith(12);
      // Primero desvincula y después borra (llave foránea)
      expect(
        mockQuestionRepository.update.mock.invocationCallOrder[0],
      ).toBeLessThan(
        mockModificationsRepository.delete.mock.invocationCallOrder[0],
      );
      expect(result).toEqual({ id: 12 });
    });

    it('should let a moderator delete a modification of another user', async () => {
      // ARRANGE
      mockModificationsRepository.findOne.mockResolvedValue(
        buildModification({ car: buildCar({ user_id: '7' }) }),
      );
      mockModificationsRepository.delete.mockResolvedValue({ affected: 1 });

      // ACT
      await service.remove(12, moderator);

      // ASSERT
      expect(mockModificationsRepository.delete).toHaveBeenCalledWith(12);
    });

    it('should throw ForbiddenException and not touch anything when I am neither owner nor moderator', async () => {
      // ARRANGE
      mockModificationsRepository.findOne.mockResolvedValue(
        buildModification({ car: buildCar({ user_id: '7' }) }),
      );

      // ACT + ASSERT
      await expect(service.remove(12, stranger)).rejects.toThrow(
        ForbiddenException,
      );
      expect(mockQuestionRepository.update).not.toHaveBeenCalled();
      expect(mockModificationsRepository.delete).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException when the user has no role loaded', async () => {
      // ARRANGE
      mockModificationsRepository.findOne.mockResolvedValue(
        buildModification({ car: buildCar({ user_id: '7' }) }),
      );
      const userWithoutRole = buildUser({ id: '15', role: undefined });

      // ACT + ASSERT
      await expect(service.remove(12, userWithoutRole)).rejects.toThrow(
        ForbiddenException,
      );
      expect(mockModificationsRepository.delete).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when nothing was deleted', async () => {
      // ARRANGE
      mockModificationsRepository.findOne.mockResolvedValue(
        buildModification({ car: buildCar({ user_id: '7' }) }),
      );
      mockModificationsRepository.delete.mockResolvedValue({ affected: 0 });

      // ACT + ASSERT
      await expect(service.remove(12, owner)).rejects.toThrow(
        new NotFoundException('Modification with id 12 not found'),
      );
    });

    it('should throw NotFoundException and not delete when the modification does not exist', async () => {
      // ARRANGE
      mockModificationsRepository.findOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.remove(99, owner)).rejects.toThrow(
        NotFoundException,
      );
      expect(mockQuestionRepository.update).not.toHaveBeenCalled();
      expect(mockModificationsRepository.delete).not.toHaveBeenCalled();
    });
  });
});
