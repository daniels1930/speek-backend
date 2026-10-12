import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { DataSource, ILike } from 'typeorm';

import { Car, CarType } from '../../entities/car.entity';
import { Followers } from '../../entities/followers.entity';
import { Group } from '../../entities/group.entity';
import { GroupMembers } from '../../entities/groupmembers.entity';
import {
  ModificationStatus,
  Modifications,
} from '../../entities/modifications.entity';
import { Permissions } from '../../entities/permissions.entity';
import { Post } from '../../entities/post.entity';
import { RolePermissions } from '../../entities/rolepermissions.entity';
import { Roles } from '../../entities/roles.entity';
import { User, UserStatus } from '../../entities/user.entity';

import { ChangePasswordDto } from './dto/change-password.dto';
import { UserService } from './user.service';

jest.mock('bcrypt', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

// Columnas privadas que el servicio debe pedir a propósito (tienen select: false en la entidad)
const PRIVATE_COLUMNS = [
  'user.email',
  'user.role_id',
  'user.status',
  'user.token_version',
  'user.has_completed_onboarding',
  'user.has_vehicle',
  'user.show_email',
  'user.show_vehicles',
  'user.show_posts',
  'user.show_groups',
  'user.notify_questions',
  'user.notify_follows',
  'user.notify_comments',
  'user.notify_likes',
];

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
  role_permissions: [],
  ...overrides,
});

const buildUser = (overrides: Partial<User> = {}): User => {
  const user: User = {
    id: '7',
    created_at: new Date('2026-01-15T10:00:00Z'),
    name: 'Juan Perez',
    username: 'juanito',
    email: 'juan@mail.com',
    picture: 'https://cdn.example.com/juan.png',
    bio: 'Car lover',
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

// Modificación de un carro (car es la relación de vuelta al carro que la tiene)
const buildModification = (
  car: Car,
  overrides: Partial<Modifications> = {},
): Modifications => ({
  id: '50',
  created_at: new Date('2026-03-01T10:00:00Z'),
  car_id: car.id,
  modification_catalog_id: '4',
  name: 'Turbo',
  brand: null,
  install_date: null,
  description: null,
  price: null,
  status: ModificationStatus.Installed,
  product_id: null,
  car,
  modification_catalog: {
    id: '4',
    code: 'TURBO',
    name: 'Turbo kit',
    category: 'Motor',
    modifications: [],
  },
  product: null,
  photos: [],
  questions: [],
  ...overrides,
});

const buildPost = (overrides: Partial<Post> = {}): Post => ({
  id: '40',
  created_at: new Date('2026-04-01T10:00:00Z'),
  user_id: '7',
  description: 'My first post',
  car_id: null,
  group_id: null,
  user: buildUser(),
  car: null,
  group: null,
  media: [],
  likes: [],
  comments: [],
  saved_posts: [],
  ...overrides,
});

const buildGroup = (overrides: Partial<Group> = {}): Group => ({
  id: '60',
  created_at: new Date('2026-01-20T10:00:00Z'),
  name: 'JDM Club',
  description: null,
  creator_id: '3',
  photo: null,
  related_brand: 'Honda',
  creator: buildUser({ id: '3' }),
  members: [],
  posts: [],
  ...overrides,
});

const buildGroupMember = (group: Group): GroupMembers => ({
  id: '61',
  group_id: group.id,
  user_id: '7',
  joined_at: new Date('2026-05-01T10:00:00Z'),
  group,
  user: buildUser(),
});

// Lo que debe quedar en "vehicles": el carro sin sus modificaciones
const withoutModifications = (car: Car) => {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { modifications, ...vehicle } = car;
  return vehicle;
};

describe('UserService', () => {
  let service: UserService;
  // createQueryBuilder devuelve un objeto encadenable: cada método devuelve el mismo builder
  const mockQueryBuilder = {
    addSelect: jest.fn().mockReturnThis(),
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    getOne: jest.fn(),
    getMany: jest.fn(),
  };
  const mockUserRepository = {
    createQueryBuilder: jest.fn(() => mockQueryBuilder),
    findOne: jest.fn(),
    findOneBy: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
  };
  const mockRolesRepository = {
    findOneBy: jest.fn(),
  };
  const mockCarRepository = {
    find: jest.fn(),
  };
  const mockPostRepository = {
    find: jest.fn(),
  };
  const mockGroupMembersRepository = {
    find: jest.fn(),
  };
  const mockFollowersRepository = {
    count: jest.fn(),
  };
  // transaction recibe un callback: el "manager" es lo que ese callback usa para ejecutar SQL
  const mockManager = {
    query: jest.fn(),
  };
  const mockDataSource = {
    query: jest.fn(),
    transaction: jest.fn(),
  };

  beforeEach(async () => {
    // Cleanup mocks
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService, // No está mockeado, es el servicio real que vamos a probar
        // Elementos que interactuan o usamos dentro del servicio pero no nos interesa probarlos
        { provide: getRepositoryToken(User), useValue: mockUserRepository }, // Mock del repositorio de User
        { provide: getRepositoryToken(Roles), useValue: mockRolesRepository }, // Mock del repositorio de Roles
        { provide: getRepositoryToken(Car), useValue: mockCarRepository }, // Mock del repositorio de Car
        { provide: getRepositoryToken(Post), useValue: mockPostRepository }, // Mock del repositorio de Post
        {
          provide: getRepositoryToken(GroupMembers),
          useValue: mockGroupMembersRepository,
        }, // Mock del repositorio de GroupMembers
        {
          provide: getRepositoryToken(Followers),
          useValue: mockFollowersRepository,
        }, // Mock del repositorio de Followers
        { provide: DataSource, useValue: mockDataSource }, // Mock del dataSource
      ],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findForAuth', () => {
    it('should load the user with private columns, role and permissions', async () => {
      // ARRANGE
      const mockUser = buildUser({ id: '7' });
      mockQueryBuilder.getOne.mockResolvedValue(mockUser);

      // ACT
      const user = await service.findForAuth('7');

      // ASSERT
      expect(mockUserRepository.createQueryBuilder).toHaveBeenCalledWith(
        'user',
      );
      expect(mockQueryBuilder.addSelect).toHaveBeenCalledWith(PRIVATE_COLUMNS);
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith(
        'user.role',
        'role',
      );
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith(
        'role.role_permissions',
        'rolePermission',
      );
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith(
        'rolePermission.permission',
        'permission',
      );
      expect(mockQueryBuilder.where).toHaveBeenCalledWith('user.id = :id', {
        id: '7',
      });
      expect(user).toEqual(mockUser);
    });
  });

  describe('findForLogin', () => {
    it('should search by email or username and include the password hash', async () => {
      // ARRANGE
      const mockUser = buildUser({ password_hash: 'storedHash' });
      mockQueryBuilder.getOne.mockResolvedValue(mockUser);

      // ACT
      const user = await service.findForLogin('Juan@Mail.com');

      // ASSERT
      // password_hash tiene select: false, el login la pide a propósito
      expect(mockQueryBuilder.addSelect).toHaveBeenCalledWith(
        'user.password_hash',
      );
      expect(mockQueryBuilder.addSelect).toHaveBeenCalledWith(PRIVATE_COLUMNS);
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith(
        'rolePermission.permission',
        'permission',
      );
      expect(mockQueryBuilder.where).toHaveBeenCalledWith(
        'LOWER(user.email) = LOWER(:login) OR LOWER(user.username) = LOWER(:login)',
        { login: 'Juan@Mail.com' },
      );
      expect(user).toEqual(mockUser);
    });
  });

  describe('register', () => {
    const registerInput = {
      name: 'Juan Perez',
      username: 'juanito',
      email: 'Juan@Mail.COM',
      password: 'Secret123!',
      picture: 'https://cdn.example.com/juan.png',
    };

    it('should create the user with the "user" role and the password hashed', async () => {
      // ARRANGE
      const userRole = buildRole({ id: '2', role_name: 'user' });
      const createdUser = buildUser({ id: '7' });
      mockUserRepository.findOne.mockResolvedValue(null); // correo y username libres
      mockRolesRepository.findOneBy.mockResolvedValue(userRole);
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashedPassword');
      // create devuelve lo que recibe; save le asigna el id al mismo objeto, como hace TypeORM
      mockUserRepository.create.mockImplementation((data: Partial<User>) => ({
        ...data,
      }));
      mockUserRepository.save.mockImplementation(async (entity: User) =>
        Object.assign(entity, { id: '7' }),
      );
      mockQueryBuilder.getOne.mockResolvedValue(createdUser);

      // ACT
      const user = await service.register(registerInput);

      // ASSERT
      // 1. Validó que el correo y el username estén libres (sin importar mayúsculas)
      expect(mockUserRepository.findOne).toHaveBeenCalledWith({
        where: { email: ILike('Juan@Mail.COM') },
      });
      expect(mockUserRepository.findOne).toHaveBeenCalledWith({
        where: { username: ILike('juanito') },
      });
      // 2. Buscó el rol "user"
      expect(mockRolesRepository.findOneBy).toHaveBeenCalledWith({
        role_name: 'user',
      });
      // 3. Hasheó la contraseña ORIGINAL con 10 salt rounds
      expect(bcrypt.hash).toHaveBeenCalledWith('Secret123!', 10);
      // 4. Construyó el usuario con el hash (no la original), el correo en minúsculas y el rol
      const expectedUserToSave = {
        name: 'Juan Perez',
        username: 'juanito',
        email: 'juan@mail.com',
        picture: 'https://cdn.example.com/juan.png',
        password_hash: 'hashedPassword',
        role: userRole,
      };
      expect(mockUserRepository.create).toHaveBeenCalledWith(
        expectedUserToSave,
      );
      expect(mockUserRepository.save).toHaveBeenCalledWith(
        expect.objectContaining(expectedUserToSave),
      );
      // 5. Devolvió el usuario recién creado buscándolo por su id nuevo
      expect(mockQueryBuilder.where).toHaveBeenCalledWith('user.id = :id', {
        id: '7',
      });
      expect(user).toEqual(createdUser);
    });

    it('should use the default picture with the name when no picture is sent', async () => {
      // ARRANGE
      mockUserRepository.findOne.mockResolvedValue(null);
      mockRolesRepository.findOneBy.mockResolvedValue(buildRole());
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashedPassword');
      mockUserRepository.create.mockImplementation((data: Partial<User>) => ({
        ...data,
      }));
      mockUserRepository.save.mockImplementation(async (entity: User) =>
        Object.assign(entity, { id: '7' }),
      );

      // ACT
      await service.register({ ...registerInput, picture: undefined });

      // ASSERT
      // El nombre va codificado para la URL (el espacio -> %20)
      expect(mockUserRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          picture:
            'https://ui-avatars.com/api/?background=1f2937&color=ffffff&name=Juan%20Perez',
        }),
      );
    });

    it('should throw ConflictException when the email is already used', async () => {
      // ARRANGE
      mockUserRepository.findOne.mockResolvedValueOnce(buildUser({ id: '3' }));

      // ACT + ASSERT
      await expect(service.register(registerInput)).rejects.toThrow(
        new ConflictException('An account with this email already exists'),
      );
      // Y no siguió: ni hasheó ni guardó nada
      expect(bcrypt.hash).not.toHaveBeenCalled();
      expect(mockUserRepository.save).not.toHaveBeenCalled();
    });

    it('should throw ConflictException when the username is already used', async () => {
      // ARRANGE
      // 1ª búsqueda (correo) libre, 2ª (username) ocupada
      mockUserRepository.findOne
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(buildUser({ id: '3' }));

      // ACT + ASSERT
      await expect(service.register(registerInput)).rejects.toThrow(
        new ConflictException('This username is already in use'),
      );
      expect(mockUserRepository.save).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when the "user" role does not exist', async () => {
      // ARRANGE
      mockUserRepository.findOne.mockResolvedValue(null);
      mockRolesRepository.findOneBy.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.register(registerInput)).rejects.toThrow(
        NotFoundException,
      );
      expect(mockUserRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('getMe', () => {
    it('should return my profile with my permissions and my content', async () => {
      // ARRANGE
      const currentUser = buildUser({
        id: '7',
        role: buildRole({
          role_permissions: [
            buildRolePermission('read_own_profile'),
            buildRolePermission('update_profile'),
          ],
        }),
      });
      const mockUser = buildUser({ id: '7' });
      // Un carro con modificaciones (build) y otro sin
      const carWithBuild = buildCar({ id: '20', name: 'Civic' });
      const modification = buildModification(carWithBuild);
      carWithBuild.modifications = [modification];
      const carWithoutBuild = buildCar({
        id: '21',
        name: 'Mazda 3',
        brand: 'Mazda',
        model: '3',
        is_principal: false,
      });
      const mockPosts = [buildPost({ id: '40' })];
      const mockGroup = buildGroup({ id: '60' });
      const mockMemberships = [buildGroupMember(mockGroup)];
      mockQueryBuilder.getOne.mockResolvedValue(mockUser);
      mockCarRepository.find.mockResolvedValue([carWithBuild, carWithoutBuild]);
      mockPostRepository.find.mockResolvedValue(mockPosts);
      mockGroupMembersRepository.find.mockResolvedValue(mockMemberships);
      // 1ª cuenta: seguidores (5), 2ª: seguidos (3)
      mockFollowersRepository.count
        .mockResolvedValueOnce(5)
        .mockResolvedValueOnce(3);

      // ACT
      const profile = await service.getMe(currentUser);

      // ASSERT
      // 1. Consultó el contenido de MI usuario con sus relaciones y orden
      expect(mockCarRepository.find).toHaveBeenCalledWith({
        where: { user: { id: '7' } },
        relations: { modifications: { modification_catalog: true } },
        order: { is_principal: 'DESC', created_at: 'ASC' },
      });
      expect(mockPostRepository.find).toHaveBeenCalledWith({
        where: { user_id: '7' },
        relations: { media: true, car: true, group: true },
        order: { created_at: 'DESC' },
      });
      expect(mockGroupMembersRepository.find).toHaveBeenCalledWith({
        where: { user_id: '7' },
        relations: { group: true },
        order: { joined_at: 'DESC' },
      });
      expect(mockFollowersRepository.count).toHaveBeenNthCalledWith(1, {
        where: { followed_user_id: '7' },
      });
      expect(mockFollowersRepository.count).toHaveBeenNthCalledWith(2, {
        where: { follower_user_id: '7' },
      });
      // 2. Armó el perfil: vehículos sin modificaciones, builds solo de los que tienen
      expect(profile).toEqual({
        ...mockUser,
        permissions: ['read_own_profile', 'update_profile'],
        vehicles: [
          withoutModifications(carWithBuild),
          withoutModifications(carWithoutBuild),
        ],
        builds: [
          { car_id: '20', name: 'Civic', modifications: [modification] },
        ],
        posts: mockPosts,
        groups: [mockGroup],
        followers_count: 5,
        following_count: 3,
      });
    });

    it('should return no permissions when my role has none loaded', async () => {
      // ARRANGE
      mockQueryBuilder.getOne.mockResolvedValue(buildUser({ id: '7' }));
      mockCarRepository.find.mockResolvedValue([]);
      mockPostRepository.find.mockResolvedValue([]);
      mockGroupMembersRepository.find.mockResolvedValue([]);
      mockFollowersRepository.count.mockResolvedValue(0);

      // ACT
      const profile = await service.getMe(buildUser({ role: undefined }));

      // ASSERT
      expect(profile.permissions).toEqual([]);
    });

    it('should throw NotFoundException when my account is closed', async () => {
      // ARRANGE
      mockQueryBuilder.getOne.mockResolvedValue(
        buildUser({ status: UserStatus.Closed }),
      );

      // ACT + ASSERT
      await expect(service.getMe(buildUser())).rejects.toThrow(
        NotFoundException,
      );
      expect(mockCarRepository.find).not.toHaveBeenCalled();
    });
  });

  describe('getPublicProfile', () => {
    // Contenido del perfil: un carro con build, un post y un grupo
    const arrangeContent = () => {
      const car = buildCar({ id: '20', name: 'Civic' });
      const modification = buildModification(car);
      car.modifications = [modification];
      const mockPosts = [buildPost({ id: '40' })];
      const mockGroup = buildGroup({ id: '60' });
      mockCarRepository.find.mockResolvedValue([car]);
      mockPostRepository.find.mockResolvedValue(mockPosts);
      mockGroupMembersRepository.find.mockResolvedValue([
        buildGroupMember(mockGroup),
      ]);
      mockFollowersRepository.count
        .mockResolvedValueOnce(5)
        .mockResolvedValueOnce(3);
      return { car, modification, mockPosts, mockGroup };
    };

    it('should show email and posts but hide vehicles and groups', async () => {
      // ARRANGE
      const mockUser = buildUser({
        id: '9',
        show_email: true,
        show_vehicles: false,
        show_posts: true,
        show_groups: false,
      });
      mockQueryBuilder.getOne.mockResolvedValue(mockUser);
      const { mockPosts } = arrangeContent();

      // ACT
      const profile = await service.getPublicProfile('9');

      // ASSERT
      expect(mockQueryBuilder.where).toHaveBeenCalledWith('user.id = :id', {
        id: '9',
      });
      expect(profile).toEqual({
        id: '9',
        name: 'Juan Perez',
        username: 'juanito',
        picture: 'https://cdn.example.com/juan.png',
        bio: 'Car lover',
        created_at: mockUser.created_at,
        email: 'juan@mail.com',
        vehicles: [],
        builds: [],
        posts: mockPosts,
        groups: [],
        followers_count: 5,
        following_count: 3,
      });
      // Nunca expone datos privados de la cuenta
      expect(profile).not.toHaveProperty('status');
      expect(profile).not.toHaveProperty('password_hash');
    });

    it('should hide email and posts but show vehicles and groups', async () => {
      // ARRANGE
      mockQueryBuilder.getOne.mockResolvedValue(
        buildUser({
          id: '9',
          show_email: false,
          show_vehicles: true,
          show_posts: false,
          show_groups: true,
        }),
      );
      const { car, modification, mockGroup } = arrangeContent();

      // ACT
      const profile = await service.getPublicProfile('9');

      // ASSERT
      expect(profile.email).toBeUndefined();
      expect(profile.vehicles).toEqual([withoutModifications(car)]);
      expect(profile.builds).toEqual([
        { car_id: '20', name: 'Civic', modifications: [modification] },
      ]);
      expect(profile.posts).toEqual([]);
      expect(profile.groups).toEqual([mockGroup]);
    });

    it('should throw NotFoundException when the user does not exist', async () => {
      // ARRANGE
      mockQueryBuilder.getOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.getPublicProfile('99')).rejects.toThrow(
        new NotFoundException('User with id 99 not found'),
      );
      expect(mockCarRepository.find).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when the account is closed', async () => {
      // ARRANGE
      mockQueryBuilder.getOne.mockResolvedValue(
        buildUser({ id: '9', status: UserStatus.Closed }),
      );

      // ACT + ASSERT
      await expect(service.getPublicProfile('9')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('completeOnboarding', () => {
    it('should save the answer and send the user to add a vehicle', async () => {
      // ARRANGE
      const currentUser = buildUser({ id: '7' });

      // ACT
      const result = await service.completeOnboarding(currentUser, {
        has_vehicle: true,
      });

      // ASSERT
      expect(mockUserRepository.update).toHaveBeenCalledWith('7', {
        has_vehicle: true,
        has_completed_onboarding: true,
      });
      expect(result).toEqual({
        has_completed_onboarding: true,
        has_vehicle: true,
        next_step: 'add_vehicle',
      });
    });

    it('should send the user to the community when they have no vehicle', async () => {
      // ARRANGE
      const currentUser = buildUser({ id: '7' });

      // ACT
      const result = await service.completeOnboarding(currentUser, {
        has_vehicle: false,
      });

      // ASSERT
      expect(mockUserRepository.update).toHaveBeenCalledWith('7', {
        has_vehicle: false,
        has_completed_onboarding: true,
      });
      expect(result.next_step).toBe('community');
    });
  });

  describe('updateProfile', () => {
    it('should save only the fields that were sent and return the updated profile', async () => {
      // ARRANGE
      const currentUser = buildUser({ id: '7' });
      const updatedUser = buildUser({ id: '7', username: 'new_name' });
      mockUserRepository.findOne.mockResolvedValue(null); // username libre
      mockQueryBuilder.getOne.mockResolvedValue(updatedUser);

      // ACT
      // name y picture llegan como undefined (así quedan los campos opcionales del DTO)
      const result = await service.updateProfile(currentUser, {
        name: undefined,
        username: 'new_name',
        bio: 'New bio',
        picture: undefined,
      });

      // ASSERT
      expect(mockUserRepository.findOne).toHaveBeenCalledWith({
        where: { username: ILike('new_name') },
      });
      // Los campos undefined NO se mandan al update
      expect(mockUserRepository.update).toHaveBeenCalledWith('7', {
        username: 'new_name',
        bio: 'New bio',
      });
      expect(result).toEqual(updatedUser);
    });

    it('should allow keeping my own username', async () => {
      // ARRANGE
      const currentUser = buildUser({ id: '7', username: 'juanito' });
      // El username "existe"... pero es mío
      mockUserRepository.findOne.mockResolvedValue(buildUser({ id: '7' }));
      mockQueryBuilder.getOne.mockResolvedValue(currentUser);

      // ACT
      await service.updateProfile(currentUser, { username: 'JUANITO' });

      // ASSERT
      expect(mockUserRepository.update).toHaveBeenCalledWith('7', {
        username: 'JUANITO',
      });
    });

    it('should throw ConflictException when the username belongs to another user', async () => {
      // ARRANGE
      mockUserRepository.findOne.mockResolvedValue(buildUser({ id: '3' }));

      // ACT + ASSERT
      await expect(
        service.updateProfile(buildUser({ id: '7' }), { username: 'taken' }),
      ).rejects.toThrow(ConflictException);
      expect(mockUserRepository.update).not.toHaveBeenCalled();
    });

    it('should not check the username when it is not sent', async () => {
      // ARRANGE
      mockQueryBuilder.getOne.mockResolvedValue(buildUser({ id: '7' }));

      // ACT
      await service.updateProfile(buildUser({ id: '7' }), { bio: 'New bio' });

      // ASSERT
      expect(mockUserRepository.findOne).not.toHaveBeenCalled();
      expect(mockUserRepository.update).toHaveBeenCalledWith('7', {
        bio: 'New bio',
      });
    });

    it('should not update when no field has a value', async () => {
      // ARRANGE
      const currentUser = buildUser({ id: '7' });
      mockQueryBuilder.getOne.mockResolvedValue(currentUser);

      // ACT
      const result = await service.updateProfile(currentUser, {
        name: undefined,
        bio: undefined,
      });

      // ASSERT
      // Sin cambios: update() con un objeto vacío haría fallar a TypeORM
      expect(mockUserRepository.update).not.toHaveBeenCalled();
      expect(result).toEqual(currentUser);
    });
  });

  describe('changePassword', () => {
    it('should check the current password and save the new one hashed', async () => {
      // ARRANGE
      mockQueryBuilder.getOne.mockResolvedValue(
        buildUser({ id: '7', password_hash: 'storedHash' }),
      );
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      (bcrypt.hash as jest.Mock).mockResolvedValue('newHashedPassword');

      // ACT
      const result = await service.changePassword(buildUser({ id: '7' }), {
        currentPassword: 'OldSecret1!',
        newPassword: 'NewSecret2!',
        confirmPassword: 'NewSecret2!',
      });

      // ASSERT
      // 1. Pidió el hash guardado de ESE usuario y comparó la contraseña ACTUAL
      expect(mockQueryBuilder.addSelect).toHaveBeenCalledWith(
        'user.password_hash',
      );
      expect(mockQueryBuilder.where).toHaveBeenCalledWith('user.id = :userId', {
        userId: '7',
      });
      expect(bcrypt.compare).toHaveBeenCalledWith('OldSecret1!', 'storedHash');
      // 2. Hasheó la NUEVA con 10 salt rounds y guardó solo el hash
      expect(bcrypt.hash).toHaveBeenCalledWith('NewSecret2!', 10);
      expect(mockUserRepository.update).toHaveBeenCalledWith('7', {
        password_hash: 'newHashedPassword',
      });
      expect(result).toEqual({ message: 'Password updated successfully' });
    });

    it('should throw BadRequestException when the confirmation does not match', async () => {
      // ARRANGE
      const changePasswordInput: ChangePasswordDto = {
        currentPassword: 'OldSecret1!',
        newPassword: 'NewSecret2!',
        confirmPassword: 'Different3!', // no coincide con la nueva
      };

      // ACT + ASSERT
      await expect(
        service.changePassword(buildUser(), changePasswordInput),
      ).rejects.toThrow(
        new BadRequestException(
          'The new password and its confirmation do not match',
        ),
      );
      expect(bcrypt.compare).not.toHaveBeenCalled();
      expect(mockUserRepository.update).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException when the new password is the current one', async () => {
      // ARRANGE
      const changePasswordInput: ChangePasswordDto = {
        currentPassword: 'SameSecret1!',
        newPassword: 'SameSecret1!', // igual a la actual
        confirmPassword: 'SameSecret1!',
      };

      // ACT + ASSERT
      await expect(
        service.changePassword(buildUser(), changePasswordInput),
      ).rejects.toThrow(
        new BadRequestException(
          'The new password must be different from the current password',
        ),
      );
      expect(mockUserRepository.update).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException when the current password is wrong', async () => {
      // ARRANGE
      mockQueryBuilder.getOne.mockResolvedValue(
        buildUser({ password_hash: 'storedHash' }),
      );
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      // ACT + ASSERT
      await expect(
        service.changePassword(buildUser(), {
          currentPassword: 'Wrong1!',
          newPassword: 'NewSecret2!',
          confirmPassword: 'NewSecret2!',
        }),
      ).rejects.toThrow(UnauthorizedException);
      expect(bcrypt.hash).not.toHaveBeenCalled();
      expect(mockUserRepository.update).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException when the user has no password saved', async () => {
      // ARRANGE
      mockQueryBuilder.getOne.mockResolvedValue(
        buildUser({ password_hash: null }),
      );

      // ACT + ASSERT
      await expect(
        service.changePassword(buildUser(), {
          currentPassword: 'OldSecret1!',
          newPassword: 'NewSecret2!',
          confirmPassword: 'NewSecret2!',
        }),
      ).rejects.toThrow(UnauthorizedException);
      expect(bcrypt.compare).not.toHaveBeenCalled();
      expect(mockUserRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('changeEmail', () => {
    it('should save the new email in lowercase after checking the password', async () => {
      // ARRANGE
      const updatedUser = buildUser({ id: '7', email: 'new@mail.com' });
      // getOne: 1ª para la contraseña, 2ª para devolver el perfil actualizado
      mockQueryBuilder.getOne
        .mockResolvedValueOnce(buildUser({ password_hash: 'storedHash' }))
        .mockResolvedValueOnce(updatedUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      mockUserRepository.findOne.mockResolvedValue(null); // correo libre

      // ACT
      const result = await service.changeEmail(buildUser({ id: '7' }), {
        email: 'New@Mail.com',
        password: 'Secret123!',
      });

      // ASSERT
      expect(bcrypt.compare).toHaveBeenCalledWith('Secret123!', 'storedHash');
      expect(mockUserRepository.findOne).toHaveBeenCalledWith({
        where: { email: ILike('New@Mail.com') },
      });
      expect(mockUserRepository.update).toHaveBeenCalledWith('7', {
        email: 'new@mail.com',
      });
      expect(result).toEqual(updatedUser);
    });

    it('should allow an email that already belongs to me', async () => {
      // ARRANGE
      mockQueryBuilder.getOne.mockResolvedValue(
        buildUser({ id: '7', password_hash: 'storedHash' }),
      );
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      mockUserRepository.findOne.mockResolvedValue(buildUser({ id: '7' }));

      // ACT
      await service.changeEmail(buildUser({ id: '7' }), {
        email: 'JUAN@mail.com',
        password: 'Secret123!',
      });

      // ASSERT
      expect(mockUserRepository.update).toHaveBeenCalledWith('7', {
        email: 'juan@mail.com',
      });
    });

    it('should throw UnauthorizedException and not check the email when the password is wrong', async () => {
      // ARRANGE
      mockQueryBuilder.getOne.mockResolvedValue(
        buildUser({ password_hash: 'storedHash' }),
      );
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      // ACT + ASSERT
      await expect(
        service.changeEmail(buildUser({ id: '7' }), {
          email: 'new@mail.com',
          password: 'Wrong1!',
        }),
      ).rejects.toThrow(UnauthorizedException);
      expect(mockUserRepository.findOne).not.toHaveBeenCalled();
      expect(mockUserRepository.update).not.toHaveBeenCalled();
    });

    it('should throw ConflictException when the email belongs to another user', async () => {
      // ARRANGE
      mockQueryBuilder.getOne.mockResolvedValue(
        buildUser({ password_hash: 'storedHash' }),
      );
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      mockUserRepository.findOne.mockResolvedValue(buildUser({ id: '3' }));

      // ACT + ASSERT
      await expect(
        service.changeEmail(buildUser({ id: '7' }), {
          email: 'taken@mail.com',
          password: 'Secret123!',
        }),
      ).rejects.toThrow(ConflictException);
      expect(mockUserRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('updatePrivacy', () => {
    it('should save only the sent options and return only the privacy settings', async () => {
      // ARRANGE
      // Valores contrarios a los de por defecto: así un valor quemado en el código no pasa
      mockQueryBuilder.getOne.mockResolvedValue(
        buildUser({
          id: '7',
          show_email: true,
          show_vehicles: false,
          show_posts: false,
          show_groups: false,
        }),
      );

      // ACT
      const result = await service.updatePrivacy(buildUser({ id: '7' }), {
        show_email: true,
        show_vehicles: false,
        show_posts: undefined,
      });

      // ASSERT
      expect(mockUserRepository.update).toHaveBeenCalledWith('7', {
        show_email: true,
        show_vehicles: false,
      });
      expect(result).toEqual({
        show_email: true,
        show_vehicles: false,
        show_posts: false,
        show_groups: false,
      });
    });

    it('should not update when no option is sent', async () => {
      // ARRANGE
      mockQueryBuilder.getOne.mockResolvedValue(buildUser({ id: '7' }));

      // ACT
      await service.updatePrivacy(buildUser({ id: '7' }), {});

      // ASSERT
      expect(mockUserRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('updateNotificationSettings', () => {
    it('should save only the sent options and return only the notification settings', async () => {
      // ARRANGE
      // Valores contrarios a los de por defecto (true): así un valor quemado en el código no pasa
      mockQueryBuilder.getOne.mockResolvedValue(
        buildUser({
          id: '7',
          notify_questions: false,
          notify_follows: false,
          notify_comments: false,
          notify_likes: false,
        }),
      );

      // ACT
      const result = await service.updateNotificationSettings(
        buildUser({ id: '7' }),
        {
          notify_questions: false,
          notify_likes: false,
          notify_follows: undefined,
        },
      );

      // ASSERT
      expect(mockUserRepository.update).toHaveBeenCalledWith('7', {
        notify_questions: false,
        notify_likes: false,
      });
      expect(result).toEqual({
        notify_questions: false,
        notify_follows: false,
        notify_comments: false,
        notify_likes: false,
      });
    });

    it('should not update when no option is sent', async () => {
      // ARRANGE
      mockQueryBuilder.getOne.mockResolvedValue(buildUser({ id: '7' }));

      // ACT
      await service.updateNotificationSettings(buildUser({ id: '7' }), {});

      // ASSERT
      expect(mockUserRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('closeAccount', () => {
    it('should mark the account as closed after checking the password', async () => {
      // ARRANGE
      mockQueryBuilder.getOne.mockResolvedValue(
        buildUser({ password_hash: 'storedHash' }),
      );
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      // ACT
      const result = await service.closeAccount(buildUser({ id: '7' }), {
        password: 'Secret123!',
        confirm: true,
      });

      // ASSERT
      expect(bcrypt.compare).toHaveBeenCalledWith('Secret123!', 'storedHash');
      expect(mockUserRepository.update).toHaveBeenCalledWith('7', {
        status: UserStatus.Closed,
      });
      expect(result).toEqual({ message: 'Your account has been closed' });
    });

    it('should throw UnauthorizedException and not close the account when the password is wrong', async () => {
      // ARRANGE
      mockQueryBuilder.getOne.mockResolvedValue(
        buildUser({ password_hash: 'storedHash' }),
      );
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      // ACT + ASSERT
      await expect(
        service.closeAccount(buildUser({ id: '7' }), {
          password: 'Wrong1!',
          confirm: true,
        }),
      ).rejects.toThrow(UnauthorizedException);
      expect(mockUserRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should list every user with role and private columns, newest first', async () => {
      // ARRANGE
      const mockUsers = [buildUser({ id: '1' }), buildUser({ id: '2' })];
      mockQueryBuilder.getMany.mockResolvedValue(mockUsers);

      // ACT
      const users = await service.findAll();

      // ASSERT
      expect(mockUserRepository.createQueryBuilder).toHaveBeenCalledWith(
        'user',
      );
      expect(mockQueryBuilder.addSelect).toHaveBeenCalledWith(PRIVATE_COLUMNS);
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith(
        'user.role',
        'role',
      );
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'user.created_at',
        'DESC',
      );
      // Sin filtros no agrega condiciones
      expect(mockQueryBuilder.andWhere).not.toHaveBeenCalled();
      expect(users).toEqual(mockUsers);
    });

    it('should filter by status', async () => {
      // ARRANGE
      mockQueryBuilder.getMany.mockResolvedValue([]);

      // ACT
      await service.findAll(undefined, UserStatus.Suspended);

      // ASSERT
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledTimes(1);
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'user.status = :status',
        { status: 'suspended' },
      );
    });

    it('should search by username, name or email without the extra spaces', async () => {
      // ARRANGE
      mockQueryBuilder.getMany.mockResolvedValue([]);

      // ACT
      await service.findAll('  juan  ');

      // ASSERT
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledTimes(1);
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        '(user.username ILIKE :search OR user.name ILIKE :search OR user.email ILIKE :search)',
        { search: '%juan%' },
      );
    });

    it('should ignore a search made only of spaces', async () => {
      // ARRANGE
      mockQueryBuilder.getMany.mockResolvedValue([]);

      // ACT
      await service.findAll('   ');

      // ASSERT
      expect(mockQueryBuilder.andWhere).not.toHaveBeenCalled();
    });
  });

  describe('setStatus', () => {
    const admin = buildUser({ id: '1' });

    it('should suspend an active account', async () => {
      // ARRANGE
      const suspendedUser = buildUser({
        id: '9',
        status: UserStatus.Suspended,
      });
      // getOne: 1ª valida que existe, 2ª devuelve el actualizado
      mockQueryBuilder.getOne
        .mockResolvedValueOnce(
          buildUser({ id: '9', status: UserStatus.Active }),
        )
        .mockResolvedValueOnce(suspendedUser);

      // ACT
      const result = await service.setStatus('9', UserStatus.Suspended, admin);

      // ASSERT
      expect(mockQueryBuilder.where).toHaveBeenCalledWith('user.id = :id', {
        id: '9',
      });
      expect(mockUserRepository.update).toHaveBeenCalledWith('9', {
        status: UserStatus.Suspended,
      });
      expect(result).toEqual(suspendedUser);
    });

    it('should reactivate a suspended account', async () => {
      // ARRANGE
      mockQueryBuilder.getOne.mockResolvedValue(
        buildUser({ id: '9', status: UserStatus.Suspended }),
      );

      // ACT
      await service.setStatus('9', UserStatus.Active, admin);

      // ASSERT
      expect(mockUserRepository.update).toHaveBeenCalledWith('9', {
        status: UserStatus.Active,
      });
    });

    it('should throw ConflictException when the account is already suspended', async () => {
      // ARRANGE
      mockQueryBuilder.getOne.mockResolvedValue(
        buildUser({ id: '9', status: UserStatus.Suspended }),
      );

      // ACT + ASSERT
      await expect(
        service.setStatus('9', UserStatus.Suspended, admin),
      ).rejects.toThrow(
        new ConflictException('The account is already suspended'),
      );
      expect(mockUserRepository.update).not.toHaveBeenCalled();
    });

    it('should throw ConflictException when the account is already active', async () => {
      // ARRANGE
      mockQueryBuilder.getOne.mockResolvedValue(
        buildUser({ id: '9', status: UserStatus.Active }),
      );

      // ACT + ASSERT
      await expect(
        service.setStatus('9', UserStatus.Active, admin),
      ).rejects.toThrow(new ConflictException('The account is already active'));
      expect(mockUserRepository.update).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException when the admin targets their own account', async () => {
      // ARRANGE
      const ownId = admin.id; // el admin intenta suspenderse a sí mismo

      // ACT + ASSERT
      await expect(
        service.setStatus(ownId, UserStatus.Suspended, admin),
      ).rejects.toThrow(ForbiddenException);
      // Se detuvo antes de consultar nada
      expect(mockUserRepository.createQueryBuilder).not.toHaveBeenCalled();
      expect(mockUserRepository.update).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when the user does not exist', async () => {
      // ARRANGE
      mockQueryBuilder.getOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(
        service.setStatus('99', UserStatus.Suspended, admin),
      ).rejects.toThrow(NotFoundException);
      expect(mockUserRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('assignRole', () => {
    const admin = buildUser({ id: '1' });

    it('should assign the requested role to the user', async () => {
      // ARRANGE
      const moderatorRole = buildRole({ id: '5', role_name: 'moderator' });
      const updatedUser = buildUser({ id: '9', role: moderatorRole });
      mockQueryBuilder.getOne
        .mockResolvedValueOnce(buildUser({ id: '9' }))
        .mockResolvedValueOnce(updatedUser);
      mockRolesRepository.findOneBy.mockResolvedValue(moderatorRole);

      // ACT
      const result = await service.assignRole(
        '9',
        { role: 'moderator' },
        admin,
      );

      // ASSERT
      expect(mockRolesRepository.findOneBy).toHaveBeenCalledWith({
        role_name: 'moderator',
      });
      expect(mockUserRepository.update).toHaveBeenCalledWith('9', {
        role: moderatorRole,
      });
      expect(result).toEqual(updatedUser);
    });

    it('should throw NotFoundException when the role does not exist', async () => {
      // ARRANGE
      mockQueryBuilder.getOne.mockResolvedValue(buildUser({ id: '9' }));
      mockRolesRepository.findOneBy.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(
        service.assignRole('9', { role: 'ghost' }, admin),
      ).rejects.toThrow(new NotFoundException('Role "ghost" does not exist'));
      expect(mockUserRepository.update).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when the user does not exist', async () => {
      // ARRANGE
      mockQueryBuilder.getOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(
        service.assignRole('99', { role: 'moderator' }, admin),
      ).rejects.toThrow(NotFoundException);
      expect(mockRolesRepository.findOneBy).not.toHaveBeenCalled();
      expect(mockUserRepository.update).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException when the admin targets their own account', async () => {
      // ARRANGE
      const ownId = admin.id; // el admin intenta cambiarse el rol a sí mismo

      // ACT + ASSERT
      await expect(
        service.assignRole(ownId, { role: 'user' }, admin),
      ).rejects.toThrow(ForbiddenException);
      expect(mockUserRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('adminSummary', () => {
    it('should count users by status and the rows of each table', async () => {
      // ARRANGE
      // Un número distinto por tabla para que un cruce de tablas no pase por casualidad
      const rowsByTable: Record<string, string> = {
        Car: '11',
        Post: '22',
        Group: '33',
        Product: '44',
        Orders: '55',
      };
      mockDataSource.query.mockImplementation(async (sql: string) => {
        if (sql.includes('GROUP BY status')) {
          return [
            { status: 'active', n: '12' },
            { status: 'suspended', n: '3' },
          ];
        }
        const table = /FROM "(\w+)"/.exec(sql)?.[1] ?? '';
        return [{ n: rowsByTable[table] }];
      });

      // ACT
      const summary = await service.adminSummary();

      // ASSERT
      expect(mockDataSource.query).toHaveBeenCalledWith(
        'SELECT status, COUNT(*) AS n FROM "User" GROUP BY status',
      );
      expect(mockDataSource.query).toHaveBeenCalledWith(
        'SELECT COUNT(*) AS n FROM "Orders"',
      );
      // Los conteos llegan como texto de Postgres y se devuelven como números
      expect(summary).toEqual({
        users: { active: 12, suspended: 3 },
        vehicles: 11,
        posts: 22,
        groups: 33,
        products: 44,
        orders: 55,
      });
    });
  });

  describe('remove', () => {
    const admin = buildUser({ id: '1' });

    it('should delete the account and all its content in one transaction', async () => {
      // ARRANGE
      mockUserRepository.findOneBy.mockResolvedValue(buildUser({ id: '9' }));
      // La transacción ejecuta el callback con el manager mock
      mockDataSource.transaction.mockImplementation(
        async (work: (manager: typeof mockManager) => Promise<void>) =>
          work(mockManager),
      );

      // ACT
      const result = await service.remove('9', admin);

      // ASSERT
      expect(mockUserRepository.findOneBy).toHaveBeenCalledWith({ id: '9' });
      expect(mockDataSource.transaction).toHaveBeenCalledTimes(1);
      // 20 sentencias, todas con el id del usuario borrado como parámetro
      expect(mockManager.query).toHaveBeenCalledTimes(20);
      for (const [, params] of mockManager.query.mock.calls as [
        string,
        string[],
      ][]) {
        expect(params).toEqual(['9']);
      }
      // Los posts de OTROS que apuntan a mis vehículos o grupos se conservan (solo pierden la asociación)
      expect(mockManager.query).toHaveBeenCalledWith(
        'UPDATE "Post" SET car_id = NULL WHERE car_id IN (SELECT id FROM "Car" WHERE user_id = $1) AND user_id <> $1',
        ['9'],
      );
      expect(mockManager.query).toHaveBeenCalledWith(
        'UPDATE "Post" SET group_id = NULL WHERE group_id IN (SELECT id FROM "Group" WHERE creator_id = $1) AND user_id <> $1',
        ['9'],
      );
      // Por las llaves foráneas, el usuario se borra al final
      expect(mockManager.query).toHaveBeenLastCalledWith(
        'DELETE FROM "User" WHERE id = $1',
        ['9'],
      );
      expect(result).toEqual({
        id: '9',
        message: 'Account permanently deleted',
      });
    });

    it('should throw ForbiddenException when the admin targets their own account', async () => {
      // ARRANGE
      const ownId = admin.id; // el admin intenta borrarse a sí mismo

      // ACT + ASSERT
      await expect(service.remove(ownId, admin)).rejects.toThrow(
        ForbiddenException,
      );
      expect(mockUserRepository.findOneBy).not.toHaveBeenCalled();
      expect(mockDataSource.transaction).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException and not delete anything when the user does not exist', async () => {
      // ARRANGE
      mockUserRepository.findOneBy.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.remove('99', admin)).rejects.toThrow(
        new NotFoundException('User with id 99 not found'),
      );
      expect(mockDataSource.transaction).not.toHaveBeenCalled();
    });
  });
});
