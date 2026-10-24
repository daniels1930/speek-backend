import {
  BadRequestException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { MoreThan } from 'typeorm';

import { Car } from '../entities/car.entity';
import { Permissions } from '../entities/permissions.entity';
import { RolePermissions } from '../entities/rolepermissions.entity';
import { Roles } from '../entities/roles.entity';
import { User, UserStatus } from '../entities/user.entity';
import { MailService } from '../mail/mail.service';

import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { UserService } from './user/user.service';

jest.mock('bcrypt', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

// randomBytes es aleatorio: se mockea para que el token sea predecible.
// El resto de crypto (createHash) queda real
jest.mock('crypto', () => {
  const actual = jest.requireActual<typeof import('crypto')>('crypto');
  return { ...actual, randomBytes: jest.fn(actual.randomBytes) };
});

// Token que "genera" randomBytes en las pruebas y su sha256 (calculado aparte, no con el servicio)
const RESET_TOKEN = 'ab'.repeat(32);
const RESET_TOKEN_HASH =
  '271a413bd339c5709fdceaec41f14f11e9fbfb5042d72d331c65f32b284cd09a';
const FIXED_NOW = new Date('2026-10-11T12:00:00.000Z');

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
    role_name: 'admin',
    users: [],
    role_permissions: [],
  },
  permission: buildPermission(code),
});

const buildRole = (overrides: Partial<Roles> = {}): Roles => ({
  id: '2',
  created_at: new Date('2026-01-15T10:00:00Z'),
  role_name: 'admin',
  users: [],
  role_permissions: [
    buildRolePermission('manage_roles'),
    buildRolePermission('delete_post'),
  ],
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
    token_version: 3,
    has_completed_onboarding: true,
    has_vehicle: true,
    password_hash: 'storedHash',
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

describe('AuthService', () => {
  let service: AuthService;
  const mockUserService = {
    register: jest.fn(),
    findForLogin: jest.fn(),
  };
  const mockJwtService = {
    sign: jest.fn(),
  };
  const mockConfigService = {
    get: jest.fn(),
  };
  const mockUserRepository = {
    increment: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
  };
  const mockCarRepository = {
    count: jest.fn(),
  };
  const mockMailService = {
    sendPasswordResetEmail: jest.fn(),
  };

  beforeEach(async () => {
    // Cleanup mocks
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService, // No está mockeado, es el servicio real que vamos a probar
        // Elementos que interactuan o usamos dentro del servicio pero no nos interesa probarlos
        { provide: UserService, useValue: mockUserService }, // Mock del userService
        { provide: JwtService, useValue: mockJwtService }, // Mock del jwtService
        { provide: ConfigService, useValue: mockConfigService }, // Mock del configService
        { provide: MailService, useValue: mockMailService }, // Mock del mailService (no envía correos de verdad)
        { provide: getRepositoryToken(User), useValue: mockUserRepository }, // Mock del repositorio de User
        { provide: getRepositoryToken(Car), useValue: mockCarRepository }, // Mock del repositorio de Car
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('login', () => {
    const loginInput: LoginDto = {
      login: 'Juan@Mail.com',
      password: 'Secret123!',
    };

    it('should return a session with a token signed with the user data', async () => {
      // ARRANGE
      const mockUser = buildUser();
      mockUserService.findForLogin.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      mockJwtService.sign.mockReturnValue('signed.jwt.token');
      mockCarRepository.count.mockResolvedValue(2);

      // ACT
      const session = await service.login(loginInput);

      // ASSERT
      // 1. Buscó al usuario con lo que escribió (correo o username)
      expect(mockUserService.findForLogin).toHaveBeenCalledWith(
        'Juan@Mail.com',
      );
      // 2. Comparó la contraseña escrita con el hash guardado
      expect(bcrypt.compare).toHaveBeenCalledWith('Secret123!', 'storedHash');
      // 3. Firmó el token con el payload exacto (permisos sacados del rol)
      expect(mockJwtService.sign).toHaveBeenCalledWith({
        sub: '7',
        email: 'juan@mail.com',
        role: 'admin',
        permissions: ['manage_roles', 'delete_post'],
        token_version: 3,
      });
      // 4. Contó los vehículos de ESE usuario
      expect(mockCarRepository.count).toHaveBeenCalledWith({
        where: { user: { id: '7' } },
      });
      // 5. Armó la respuesta (sin contraseña ni datos internos)
      expect(session).toEqual({
        access_token: 'signed.jwt.token',
        token_type: 'Bearer',
        user: {
          id: '7',
          name: 'Juan Perez',
          username: 'juanito',
          email: 'juan@mail.com',
          picture: 'https://cdn.example.com/juan.png',
          role: 'admin',
          permissions: ['manage_roles', 'delete_post'],
          vehicles_count: 2,
          onboarding: {
            completed: true,
            has_vehicle: true,
            next_step: null,
          },
        },
      });
      expect(session.user).not.toHaveProperty('password_hash');
    });

    it('should send the user to the vehicle question when onboarding is not completed', async () => {
      // ARRANGE
      mockUserService.findForLogin.mockResolvedValue(
        buildUser({ has_completed_onboarding: false, has_vehicle: null }),
      );
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      mockCarRepository.count.mockResolvedValue(0);

      // ACT
      const session = await service.login(loginInput);

      // ASSERT
      expect(session.user.onboarding).toEqual({
        completed: false,
        has_vehicle: null,
        next_step: 'vehicle_question',
      });
    });

    it('should sign the token with no permissions when the user has no role loaded', async () => {
      // ARRANGE
      // Usuario sin rol cargado (relación vacía): los "?." y el "?? []" del servicio
      mockUserService.findForLogin.mockResolvedValue(
        buildUser({ role: undefined }),
      );
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      mockCarRepository.count.mockResolvedValue(0);

      // ACT
      const session = await service.login(loginInput);

      // ASSERT
      expect(mockJwtService.sign).toHaveBeenCalledWith({
        sub: '7',
        email: 'juan@mail.com',
        role: undefined,
        permissions: [],
        token_version: 3,
      });
      expect(session.user.permissions).toEqual([]);
    });

    it('should throw UnauthorizedException when the user does not exist', async () => {
      // ARRANGE
      mockUserService.findForLogin.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.login(loginInput)).rejects.toThrow(
        new UnauthorizedException('Invalid credentials'),
      );
      expect(bcrypt.compare).not.toHaveBeenCalled();
      expect(mockJwtService.sign).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException when the user has no password', async () => {
      // ARRANGE
      mockUserService.findForLogin.mockResolvedValue(
        buildUser({ password_hash: null }),
      );

      // ACT + ASSERT
      await expect(service.login(loginInput)).rejects.toThrow(
        new UnauthorizedException('Invalid credentials'),
      );
      expect(bcrypt.compare).not.toHaveBeenCalled();
      expect(mockJwtService.sign).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException when the password is wrong', async () => {
      // ARRANGE
      mockUserService.findForLogin.mockResolvedValue(buildUser());
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      // ACT + ASSERT
      await expect(service.login(loginInput)).rejects.toThrow(
        new UnauthorizedException('Invalid credentials'),
      );
      expect(mockJwtService.sign).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException when the account is suspended', async () => {
      // ARRANGE
      mockUserService.findForLogin.mockResolvedValue(
        buildUser({ status: UserStatus.Suspended }),
      );
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      // ACT + ASSERT
      await expect(service.login(loginInput)).rejects.toThrow(
        ForbiddenException,
      );
      expect(mockJwtService.sign).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException when the account is closed', async () => {
      // ARRANGE
      mockUserService.findForLogin.mockResolvedValue(
        buildUser({ status: UserStatus.Closed }),
      );
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      // ACT + ASSERT
      await expect(service.login(loginInput)).rejects.toThrow(
        new UnauthorizedException('This account has been closed'),
      );
      expect(mockJwtService.sign).not.toHaveBeenCalled();
    });
  });

  describe('register', () => {
    it('should create the account and return a session for the new user', async () => {
      // ARRANGE
      const registerInput: RegisterDto = {
        name: 'Ana Gomez',
        username: 'ana_g',
        email: 'ana@mail.com',
        password: 'Secret123!',
      };
      const newUser = buildUser({
        id: '15',
        name: 'Ana Gomez',
        username: 'ana_g',
        email: 'ana@mail.com',
        token_version: 0,
        has_completed_onboarding: false,
        has_vehicle: null,
        role: buildRole({ role_name: 'user', role_permissions: [] }),
      });
      mockUserService.register.mockResolvedValue(newUser);
      mockJwtService.sign.mockReturnValue('new.jwt.token');
      mockCarRepository.count.mockResolvedValue(0);

      // ACT
      const session = await service.register(registerInput);

      // ASSERT
      expect(mockUserService.register).toHaveBeenCalledWith(registerInput);
      // El token es del usuario RECIÉN creado, no de otro
      expect(mockJwtService.sign).toHaveBeenCalledWith({
        sub: '15',
        email: 'ana@mail.com',
        role: 'user',
        permissions: [],
        token_version: 0,
      });
      expect(session.access_token).toBe('new.jwt.token');
      expect(session.user.onboarding.next_step).toBe('vehicle_question');
    });
  });

  describe('logout', () => {
    it('should increase the token version of the user', async () => {
      // ARRANGE
      const mockUser = buildUser({ id: '7' });

      // ACT
      const result = await service.logout(mockUser);

      // ASSERT
      // Subir token_version invalida los JWT emitidos antes
      expect(mockUserRepository.increment).toHaveBeenCalledWith(
        { id: '7' },
        'token_version',
        1,
      );
      expect(result).toEqual({ message: 'Signed out successfully' });
    });
  });

  describe('forgotPassword', () => {
    const genericMessage =
      'If the email exists, we will send password recovery instructions';

    // Variables de entorno simuladas: cada prueba elige el NODE_ENV
    const mockEnv = (nodeEnv: string) => {
      const env: Record<string, string> = {
        NODE_ENV: nodeEnv,
        PUBLIC_APP_URL: 'https://speek.app/',
      };
      mockConfigService.get.mockImplementation((key: string) => env[key]);
    };

    beforeEach(() => {
      // Fecha fija para poder verificar el vencimiento exacto del token
      jest.useFakeTimers({ now: FIXED_NOW, doNotFake: ['nextTick'] });
      mockMailService.sendPasswordResetEmail.mockResolvedValue(true);
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should save the token hash with 15 minutes of validity and return the token outside production', async () => {
      // ARRANGE
      mockUserRepository.findOne.mockResolvedValue(
        buildUser({ id: '7', status: UserStatus.Active }),
      );
      (randomBytes as jest.Mock).mockReturnValueOnce(Buffer.alloc(32, 0xab));
      mockEnv('development');

      // ACT
      const result = await service.forgotPassword({ email: 'Juan@Mail.COM' });

      // ASSERT
      // 1. Buscó el correo en minúsculas y pidió el email y el status a propósito
      expect(mockUserRepository.findOne).toHaveBeenCalledWith({
        where: { email: 'juan@mail.com' },
        select: { id: true, email: true, status: true },
      });
      // 2. Generó 32 bytes aleatorios
      expect(randomBytes).toHaveBeenCalledWith(32);
      // 3. Guardó el HASH del token (no el token) y el vencimiento a 15 minutos
      expect(mockUserRepository.update).toHaveBeenCalledWith('7', {
        reset_password_token: RESET_TOKEN_HASH,
        reset_password_expires: new Date('2026-10-11T12:15:00.000Z'),
      });
      // 4. Fuera de producción devuelve el token para probar en Postman
      expect(mockConfigService.get).toHaveBeenCalledWith('NODE_ENV');
      expect(result).toEqual({
        message: genericMessage,
        reset_token: RESET_TOKEN,
      });
    });

    it('should email the reset link to the user', async () => {
      // ARRANGE
      mockUserRepository.findOne.mockResolvedValue(buildUser({ id: '7' }));
      (randomBytes as jest.Mock).mockReturnValueOnce(Buffer.alloc(32, 0xab));
      mockEnv('production');

      // ACT
      await service.forgotPassword({ email: 'juan@mail.com' });

      // ASSERT
      // El link usa PUBLIC_APP_URL sin la barra final y lleva el token sin hashear
      expect(mockMailService.sendPasswordResetEmail).toHaveBeenCalledWith(
        'juan@mail.com',
        `https://speek.app/reset-password?token=${RESET_TOKEN}`,
      );
    });

    it('should not return the token in production', async () => {
      // ARRANGE
      mockUserRepository.findOne.mockResolvedValue(buildUser({ id: '7' }));
      (randomBytes as jest.Mock).mockReturnValueOnce(Buffer.alloc(32, 0xab));
      mockEnv('production');

      // ACT
      const result = await service.forgotPassword({ email: 'juan@mail.com' });

      // ASSERT
      expect(mockUserRepository.update).toHaveBeenCalled();
      expect(result).toEqual({ message: genericMessage });
      expect(result).not.toHaveProperty('reset_token');
    });

    it('should return the same message when the email could not be sent', async () => {
      // ARRANGE
      mockUserRepository.findOne.mockResolvedValue(buildUser({ id: '7' }));
      (randomBytes as jest.Mock).mockReturnValueOnce(Buffer.alloc(32, 0xab));
      mockEnv('production');
      mockMailService.sendPasswordResetEmail.mockResolvedValue(false);

      // ACT
      const result = await service.forgotPassword({ email: 'juan@mail.com' });

      // ASSERT
      // El fallo del correo no se le muestra al usuario (queda en el log del MailService)
      expect(result).toEqual({ message: genericMessage });
    });

    it('should return the same message and do nothing when the email does not exist', async () => {
      // ARRANGE
      mockUserRepository.findOne.mockResolvedValue(null);

      // ACT
      const result = await service.forgotPassword({ email: 'nobody@mail.com' });

      // ASSERT
      // Misma respuesta: no se revela si el correo existe
      expect(result).toEqual({ message: genericMessage });
      expect(randomBytes).not.toHaveBeenCalled();
      expect(mockUserRepository.update).not.toHaveBeenCalled();
      expect(mockMailService.sendPasswordResetEmail).not.toHaveBeenCalled();
    });

    it('should return the same message and do nothing when the account is not active', async () => {
      // ARRANGE
      mockUserRepository.findOne.mockResolvedValue(
        buildUser({ id: '7', status: UserStatus.Suspended }),
      );

      // ACT
      const result = await service.forgotPassword({ email: 'juan@mail.com' });

      // ASSERT
      expect(result).toEqual({ message: genericMessage });
      expect(mockUserRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('resetPassword', () => {
    beforeEach(() => {
      // Fecha fija para poder verificar el MoreThan(now) de la consulta
      jest.useFakeTimers({ now: FIXED_NOW, doNotFake: ['nextTick'] });
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should save the new hashed password and invalidate the token', async () => {
      // ARRANGE
      mockUserRepository.findOne.mockResolvedValue(buildUser({ id: '7' }));
      (bcrypt.hash as jest.Mock).mockResolvedValue('newHashedPassword');

      // ACT
      const result = await service.resetPassword({
        token: RESET_TOKEN,
        newPassword: 'NewSecret456!',
      });

      // ASSERT
      // 1. Buscó por el HASH del token y solo si no ha vencido
      expect(mockUserRepository.findOne).toHaveBeenCalledWith({
        where: {
          reset_password_token: RESET_TOKEN_HASH,
          reset_password_expires: MoreThan(FIXED_NOW),
        },
      });
      // 2. Hasheó la contraseña NUEVA con 10 salt rounds
      expect(bcrypt.hash).toHaveBeenCalledWith('NewSecret456!', 10);
      // 3. Guardó el hash y borró el token (se usa una sola vez)
      expect(mockUserRepository.update).toHaveBeenCalledWith('7', {
        password_hash: 'newHashedPassword',
        reset_password_token: null,
        reset_password_expires: null,
      });
      expect(result).toEqual({
        message: 'Password reset successfully. You can now sign in.',
      });
    });

    it('should throw BadRequestException when the token is invalid or expired', async () => {
      // ARRANGE
      mockUserRepository.findOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(
        service.resetPassword({
          token: 'wrong-token',
          newPassword: 'NewSecret456!',
        }),
      ).rejects.toThrow(BadRequestException);
      // No cambió nada
      expect(bcrypt.hash).not.toHaveBeenCalled();
      expect(mockUserRepository.update).not.toHaveBeenCalled();
    });
  });
});
