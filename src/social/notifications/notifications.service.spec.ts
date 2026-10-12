import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { Notifications } from '../../entities/notifications.entity';
import { User } from '../../entities/user.entity';

import { NotificationsService } from './notifications.service';

// Fábricas de datos de prueba (se castea con "as" porque User tiene muchos campos)
const buildUser = (overrides: Partial<User> = {}): User =>
  ({
    id: '7',
    name: 'Ana',
    username: 'ana',
    ...overrides,
  }) as User;

const buildNotification = (overrides: Partial<Notifications> = {}): Notifications => ({
  id: '40',
  created_at: new Date('2026-10-01T10:00:00Z'),
  user_id: '7',
  type: 'new_follower',
  reference_type: 'user',
  reference_id: '8',
  message: 'luis started following you',
  is_read: false,
  user: buildUser({ id: '7' }),
  ...overrides,
});

describe('NotificationsService', () => {
  let service: NotificationsService;

  const mockNotificationsRepository = {
    find: jest.fn(),
    findOneBy: jest.fn(),
    query: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
  };
  const mockUserRepository = {
    findOneBy: jest.fn(),
  };

  beforeEach(async () => {
    // Cleanup mocks
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService, // No está mockeado, es el servicio real que vamos a probar
        // Elementos que usa el servicio pero que no nos interesa probar
        { provide: getRepositoryToken(Notifications), useValue: mockNotificationsRepository },
        { provide: getRepositoryToken(User), useValue: mockUserRepository },
      ],
    }).compile();

    service = module.get<NotificationsService>(NotificationsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should insert the notification with all its fields and return it', async () => {
      // ARRANGE
      const saved = buildNotification({ id: '40' });
      mockUserRepository.findOneBy.mockResolvedValue(buildUser({ id: '7' }));
      mockNotificationsRepository.query.mockResolvedValue([{ id: '40' }]);
      mockNotificationsRepository.findOneBy.mockResolvedValue(saved);

      // ACT
      const result = await service.create({
        user_id: '7',
        type: 'new_follower',
        reference_type: 'user',
        reference_id: '8',
        message: 'luis started following you',
      });

      // ASSERT
      expect(mockUserRepository.findOneBy).toHaveBeenCalledWith({ id: '7' });
      // INSERT a mano con los valores en el mismo orden de las columnas
      expect(mockNotificationsRepository.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO "public"."Notifications"('),
        ['7', 'new_follower', 'user', '8', 'luis started following you'],
      );
      // Devuelve la notificación buscándola con el id que devolvió el INSERT
      expect(mockNotificationsRepository.findOneBy).toHaveBeenCalledWith({ id: '40' });
      expect(result).toEqual(saved);
    });

    it('should send null for reference_type and reference_id when they are not provided', async () => {
      // ARRANGE
      mockUserRepository.findOneBy.mockResolvedValue(buildUser({ id: '7' }));
      mockNotificationsRepository.query.mockResolvedValue([{ id: '41' }]);
      mockNotificationsRepository.findOneBy.mockResolvedValue(buildNotification({ id: '41' }));

      // ACT
      await service.create({ user_id: '7', type: 'info', message: 'Welcome' });

      // ASSERT
      expect(mockNotificationsRepository.query).toHaveBeenCalledWith(expect.any(String), [
        '7',
        'info',
        null,
        null,
        'Welcome',
      ]);
    });

    it('should throw NotFoundException when the user does not exist', async () => {
      // ARRANGE
      mockUserRepository.findOneBy.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.create({ user_id: '99', type: 'info', message: 'Hi' })).rejects.toThrow(
        new NotFoundException('User with id 99 not found'),
      );
      expect(mockNotificationsRepository.query).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should list every notification newest first when there are no filters', async () => {
      // ARRANGE
      const notifications = [buildNotification({ id: '1' }), buildNotification({ id: '2' })];
      mockNotificationsRepository.find.mockResolvedValue(notifications);

      // ACT
      const result = await service.findAll();

      // ASSERT
      expect(result).toEqual(notifications);
      expect(mockNotificationsRepository.find).toHaveBeenCalledWith({
        where: {},
        order: { created_at: 'DESC' },
      });
    });

    it('should filter by user when userId is given', async () => {
      // ARRANGE
      mockNotificationsRepository.find.mockResolvedValue([]);

      // ACT
      await service.findAll('7');

      // ASSERT
      expect(mockNotificationsRepository.find).toHaveBeenCalledWith({
        where: { user_id: '7' },
        order: { created_at: 'DESC' },
      });
    });

    it('should convert isRead "true" to the boolean true', async () => {
      // ARRANGE
      mockNotificationsRepository.find.mockResolvedValue([]);

      // ACT
      await service.findAll(undefined, 'true');

      // ASSERT
      expect(mockNotificationsRepository.find).toHaveBeenCalledWith({
        where: { is_read: true },
        order: { created_at: 'DESC' },
      });
    });

    it('should convert isRead "false" to the boolean false (only unread)', async () => {
      // ARRANGE
      mockNotificationsRepository.find.mockResolvedValue([]);

      // ACT
      await service.findAll('7', 'false');

      // ASSERT
      expect(mockNotificationsRepository.find).toHaveBeenCalledWith({
        where: { user_id: '7', is_read: false },
        order: { created_at: 'DESC' },
      });
    });
  });

  describe('findOne', () => {
    it('should return the notification when it exists and no current user is given', async () => {
      // ARRANGE
      const notification = buildNotification({ id: '40', user_id: '7' });
      mockNotificationsRepository.findOneBy.mockResolvedValue(notification);

      // ACT
      const result = await service.findOne('40');

      // ASSERT
      expect(result).toEqual(notification);
      expect(mockNotificationsRepository.findOneBy).toHaveBeenCalledWith({ id: '40' });
    });

    it('should return the notification when the current user is its owner', async () => {
      // ARRANGE
      const notification = buildNotification({ id: '40', user_id: '7' });
      mockNotificationsRepository.findOneBy.mockResolvedValue(notification);

      // ACT
      const result = await service.findOne('40', buildUser({ id: '7' }));

      // ASSERT
      expect(result).toEqual(notification);
    });

    it('should throw ForbiddenException when the current user is not the owner', async () => {
      // ARRANGE
      mockNotificationsRepository.findOneBy.mockResolvedValue(buildNotification({ id: '40', user_id: '7' }));

      // ACT + ASSERT
      await expect(service.findOne('40', buildUser({ id: '8' }))).rejects.toThrow(
        new ForbiddenException('Only the owner can perform this action'),
      );
    });

    it('should throw NotFoundException when the notification does not exist', async () => {
      // ARRANGE
      mockNotificationsRepository.findOneBy.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.findOne('99')).rejects.toThrow(new NotFoundException('Notification with id 99 not found'));
    });
  });

  describe('update', () => {
    it('should mark the notification as read and save it', async () => {
      // ARRANGE
      const notification = buildNotification({ id: '40', user_id: '7', is_read: false });
      mockNotificationsRepository.findOneBy.mockResolvedValue(notification);
      mockNotificationsRepository.save.mockImplementation((data: Notifications) => Promise.resolve(data));

      // ACT
      const result = await service.update('40', { is_read: true }, buildUser({ id: '7' }));

      // ASSERT
      expect(mockNotificationsRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ id: '40', is_read: true }),
      );
      expect(result.is_read).toBe(true);
    });

    it('should be able to mark a read notification as unread (false is a valid value)', async () => {
      // ARRANGE
      const notification = buildNotification({ id: '40', user_id: '7', is_read: true });
      mockNotificationsRepository.findOneBy.mockResolvedValue(notification);
      mockNotificationsRepository.save.mockImplementation((data: Notifications) => Promise.resolve(data));

      // ACT
      const result = await service.update('40', { is_read: false }, buildUser({ id: '7' }));

      // ASSERT
      expect(result.is_read).toBe(false);
    });

    it('should keep is_read unchanged when the dto does not include it', async () => {
      // ARRANGE
      const notification = buildNotification({ id: '40', user_id: '7', is_read: true });
      mockNotificationsRepository.findOneBy.mockResolvedValue(notification);
      mockNotificationsRepository.save.mockImplementation((data: Notifications) => Promise.resolve(data));

      // ACT
      const result = await service.update('40', {}, buildUser({ id: '7' }));

      // ASSERT
      expect(result.is_read).toBe(true);
    });

    it('should throw ForbiddenException and not save when the user is not the owner', async () => {
      // ARRANGE
      mockNotificationsRepository.findOneBy.mockResolvedValue(buildNotification({ id: '40', user_id: '7' }));

      // ACT + ASSERT
      await expect(service.update('40', { is_read: true }, buildUser({ id: '8' }))).rejects.toThrow(ForbiddenException);
      expect(mockNotificationsRepository.save).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException and not save when the notification does not exist', async () => {
      // ARRANGE
      mockNotificationsRepository.findOneBy.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.update('99', { is_read: true }, buildUser())).rejects.toThrow(NotFoundException);
      expect(mockNotificationsRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should remove the notification when the user is its owner', async () => {
      // ARRANGE
      const notification = buildNotification({ id: '40', user_id: '7' });
      mockNotificationsRepository.findOneBy.mockResolvedValue(notification);
      mockNotificationsRepository.remove.mockResolvedValue(notification);

      // ACT
      const result = await service.remove('40', buildUser({ id: '7' }));

      // ASSERT
      expect(mockNotificationsRepository.remove).toHaveBeenCalledWith(notification);
      expect(result).toEqual(notification);
    });

    it('should throw ForbiddenException and not remove when the user is not the owner', async () => {
      // ARRANGE
      mockNotificationsRepository.findOneBy.mockResolvedValue(buildNotification({ id: '40', user_id: '7' }));

      // ACT + ASSERT
      await expect(service.remove('40', buildUser({ id: '8' }))).rejects.toThrow(ForbiddenException);
      expect(mockNotificationsRepository.remove).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException and not remove when the notification does not exist', async () => {
      // ARRANGE
      mockNotificationsRepository.findOneBy.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.remove('99', buildUser())).rejects.toThrow(NotFoundException);
      expect(mockNotificationsRepository.remove).not.toHaveBeenCalled();
    });
  });
});
