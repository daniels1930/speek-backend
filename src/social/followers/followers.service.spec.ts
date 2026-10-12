import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { Followers } from '../../entities/followers.entity';
import { User } from '../../entities/user.entity';
import { notifyUser } from '../notifications/notify-user';

import { UpdateFollowerDto } from './dto/update-follower.dto';
import { FollowersService } from './followers.service';

// notifyUser es un helper que hace consultas SQL: lo reemplazamos por un mock
// (aquí solo nos interesa verificar CUÁNDO y CON QUÉ datos lo llama el servicio)
jest.mock('../notifications/notify-user', () => ({
  notifyUser: jest.fn(),
}));

// Fábricas de datos de prueba (se castea con "as" porque las entidades tienen muchos campos)
const buildUser = (overrides: Partial<User> = {}): User =>
  ({
    id: '7',
    name: 'Ana',
    username: 'ana',
    ...overrides,
  }) as User;

const buildFollow = (overrides: Partial<Followers> = {}): Followers =>
  ({
    id: '50',
    follower_user_id: '7',
    followed_user_id: '8',
    follower_user: buildUser({ id: '7', username: 'ana' }),
    followed_user: buildUser({ id: '8', username: 'luis' }),
    ...overrides,
  }) as Followers;

describe('FollowersService', () => {
  let service: FollowersService;

  const mockFollowersRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
    findOneBy: jest.fn(),
    query: jest.fn(),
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
        FollowersService, // No está mockeado, es el servicio real que vamos a probar
        // Elementos que usa el servicio pero que no nos interesa probar
        { provide: getRepositoryToken(Followers), useValue: mockFollowersRepository },
        { provide: getRepositoryToken(User), useValue: mockUserRepository },
      ],
    }).compile();

    service = module.get<FollowersService>(FollowersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should insert the follow, notify the followed user and return the follow', async () => {
      // ARRANGE
      const follow = buildFollow({ id: '50' });
      mockUserRepository.findOneBy.mockResolvedValue(buildUser());
      mockFollowersRepository.findOneBy.mockResolvedValue(null); // todavía no lo sigue
      mockFollowersRepository.query.mockResolvedValue([{ id: '50' }]);
      mockFollowersRepository.findOne.mockResolvedValue(follow);

      // ACT
      const result = await service.create({ follower_user_id: '7', followed_user_id: '8' });

      // ASSERT
      // 1. Validó a los dos usuarios, primero el que sigue y luego el seguido
      expect(mockUserRepository.findOneBy).toHaveBeenNthCalledWith(1, { id: '7' });
      expect(mockUserRepository.findOneBy).toHaveBeenNthCalledWith(2, { id: '8' });
      // 2. Revisó si ya lo seguía
      expect(mockFollowersRepository.findOneBy).toHaveBeenCalledWith({
        follower_user_id: '7',
        followed_user_id: '8',
      });
      // 3. INSERT a mano: primero quien sigue y después el seguido
      expect(mockFollowersRepository.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO "public"."Followers"('),
        ['7', '8'],
      );
      // 4. Buscó la relación creada con el id que devolvió el INSERT
      expect(mockFollowersRepository.findOne).toHaveBeenCalledWith({
        where: { id: '50' },
        relations: { follower_user: true, followed_user: true },
      });
      // 5. Le avisó al seguido (no al que sigue), respetando la preferencia notify_follows
      expect(notifyUser).toHaveBeenCalledWith(mockFollowersRepository, {
        userId: '8',
        actorId: '7',
        preference: 'notify_follows',
        type: 'new_follower',
        referenceType: 'user',
        referenceId: '50',
        message: 'ana started following you',
      });
      expect(result).toEqual(follow);
    });

    it('should throw BadRequestException when a user tries to follow themselves', async () => {
      // ACT + ASSERT
      await expect(service.create({ follower_user_id: '7', followed_user_id: '7' })).rejects.toThrow(
        new BadRequestException('A user cannot follow themselves'),
      );
      // Se detuvo antes de consultar nada
      expect(mockUserRepository.findOneBy).not.toHaveBeenCalled();
      expect(mockFollowersRepository.query).not.toHaveBeenCalled();
      expect(notifyUser).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when the user who follows does not exist', async () => {
      // ARRANGE
      mockUserRepository.findOneBy.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.create({ follower_user_id: '99', followed_user_id: '8' })).rejects.toThrow(
        new NotFoundException('User with id 99 not found'),
      );
      expect(mockFollowersRepository.query).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when the user to follow does not exist', async () => {
      // ARRANGE
      // 1ª llamada (el que sigue) existe, 2ª llamada (el seguido) no existe
      mockUserRepository.findOneBy.mockResolvedValueOnce(buildUser({ id: '7' })).mockResolvedValueOnce(null);

      // ACT + ASSERT
      await expect(service.create({ follower_user_id: '7', followed_user_id: '99' })).rejects.toThrow(
        new NotFoundException('User with id 99 not found'),
      );
      expect(mockFollowersRepository.query).not.toHaveBeenCalled();
    });

    it('should throw ConflictException when the user already follows that person', async () => {
      // ARRANGE
      mockUserRepository.findOneBy.mockResolvedValue(buildUser());
      mockFollowersRepository.findOneBy.mockResolvedValue(buildFollow());

      // ACT + ASSERT
      await expect(service.create({ follower_user_id: '7', followed_user_id: '8' })).rejects.toThrow(
        new ConflictException('You already follow this user'),
      );
      expect(mockFollowersRepository.query).not.toHaveBeenCalled();
      expect(notifyUser).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should list every follow relation when there are no filters', async () => {
      // ARRANGE
      const follows = [buildFollow({ id: '1' }), buildFollow({ id: '2' })];
      mockFollowersRepository.find.mockResolvedValue(follows);

      // ACT
      const result = await service.findAll();

      // ASSERT
      expect(result).toEqual(follows);
      expect(mockFollowersRepository.find).toHaveBeenCalledWith({
        where: {},
        relations: { follower_user: true, followed_user: true },
        order: { created_at: 'DESC' },
      });
    });

    it('should filter by who follows when only followerUserId is given', async () => {
      // ARRANGE
      mockFollowersRepository.find.mockResolvedValue([]);

      // ACT
      await service.findAll('7');

      // ASSERT
      expect(mockFollowersRepository.find).toHaveBeenCalledWith(
        expect.objectContaining({ where: { follower_user_id: '7' } }),
      );
    });

    it('should filter by who is followed when only followedUserId is given', async () => {
      // ARRANGE
      mockFollowersRepository.find.mockResolvedValue([]);

      // ACT
      await service.findAll(undefined, '8');

      // ASSERT
      expect(mockFollowersRepository.find).toHaveBeenCalledWith(
        expect.objectContaining({ where: { followed_user_id: '8' } }),
      );
    });

    it('should filter by both when both ids are given', async () => {
      // ARRANGE
      mockFollowersRepository.find.mockResolvedValue([]);

      // ACT
      await service.findAll('7', '8');

      // ASSERT
      expect(mockFollowersRepository.find).toHaveBeenCalledWith(
        expect.objectContaining({ where: { follower_user_id: '7', followed_user_id: '8' } }),
      );
    });
  });

  describe('findOne', () => {
    it('should return the follow relation with both users when it exists', async () => {
      // ARRANGE
      const follow = buildFollow({ id: '50' });
      mockFollowersRepository.findOne.mockResolvedValue(follow);

      // ACT
      const result = await service.findOne('50');

      // ASSERT
      expect(result).toEqual(follow);
      expect(mockFollowersRepository.findOne).toHaveBeenCalledWith({
        where: { id: '50' },
        relations: { follower_user: true, followed_user: true },
      });
    });

    it('should throw NotFoundException when the follow relation does not exist', async () => {
      // ARRANGE
      mockFollowersRepository.findOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.findOne('99')).rejects.toThrow(new NotFoundException('Follow relation with id 99 not found'));
    });
  });

  describe('update', () => {
    it('should always throw BadRequestException because a follow relation cannot be edited', () => {
      // ACT + ASSERT (update no es async: lanza el error directamente)
      expect(() => service.update('50', {} as UpdateFollowerDto)).toThrow(
        new BadRequestException('A follow relation cannot be edited. Unfollow and follow again if needed'),
      );
    });
  });

  describe('remove', () => {
    it('should remove the follow relation when the user is the one who follows', async () => {
      // ARRANGE
      const follow = buildFollow({ id: '50', follower_user_id: '7' });
      mockFollowersRepository.findOne.mockResolvedValue(follow);
      mockFollowersRepository.remove.mockResolvedValue(follow);

      // ACT
      const result = await service.remove('50', buildUser({ id: '7' }));

      // ASSERT
      expect(mockFollowersRepository.remove).toHaveBeenCalledWith(follow);
      expect(result).toEqual(follow);
    });

    it('should throw ForbiddenException and not remove when the user is not the one who follows', async () => {
      // ARRANGE
      mockFollowersRepository.findOne.mockResolvedValue(buildFollow({ id: '50', follower_user_id: '7' }));

      // ACT + ASSERT
      await expect(service.remove('50', buildUser({ id: '8' }))).rejects.toThrow(
        new ForbiddenException('Only the owner can perform this action'),
      );
      expect(mockFollowersRepository.remove).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException and not remove when the follow relation does not exist', async () => {
      // ARRANGE
      mockFollowersRepository.findOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.remove('99', buildUser())).rejects.toThrow(NotFoundException);
      expect(mockFollowersRepository.remove).not.toHaveBeenCalled();
    });
  });
});
