import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { Likes } from '../../entities/likes.entity';
import { Post } from '../../entities/post.entity';
import { User, UserStatus } from '../../entities/user.entity';

import { CreateLikeDto } from './dto/create-like.dto';
import { LikesService } from './likes.service';

const buildUser = (overrides: Partial<User> = {}): User => ({
  id: '1',
  created_at: new Date('2026-01-01T00:00:00.000Z'),
  name: 'Test User',
  username: 'testuser',
  email: 'test@speek.com',
  picture: null,
  bio: null,
  role_id: '1',
  status: UserStatus.Active,
  token_version: 0,
  has_completed_onboarding: true,
  has_vehicle: true,
  password_hash: 'hash',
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
  role: null as any,
  garage: null as any,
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
});

const buildPost = (overrides: Partial<Post> = {}): Post => ({
  id: '100',
  created_at: new Date('2026-01-01T00:00:00.000Z'),
  user_id: '15',
  description: 'Post con likes',
  car_id: null,
  group_id: null,
  user: buildUser({ id: '15' }),
  car: null,
  group: null,
  media: [],
  likes: [],
  comments: [],
  saved_posts: [],
  ...overrides,
});

const buildLike = (overrides: Partial<Likes> = {}): Likes => ({
  id: '50',
  created_at: new Date('2026-01-01T00:00:00.000Z'),
  post_id: '100',
  user_id: '7',
  post: buildPost({ id: '100' }),
  user: buildUser({ id: '7' }),
  ...overrides,
});

describe('LikesService', () => {
  let service: LikesService;

  const mockQueryBuilder = {
    leftJoin: jest.fn().mockReturnThis(),
    addSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    getMany: jest.fn(),
  };

  const mockLikesRepository = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
    count: jest.fn(),
    query: jest.fn(),
    createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
  };

  const mockPostRepository = {
    existsBy: jest.fn(),
    findOneBy: jest.fn(),
  };

  const mockUserRepository = {
    existsBy: jest.fn(),
    findOneBy: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    mockLikesRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LikesService,
        { provide: getRepositoryToken(Likes), useValue: mockLikesRepository },
        { provide: getRepositoryToken(Post), useValue: mockPostRepository },
        { provide: getRepositoryToken(User), useValue: mockUserRepository },
      ],
    }).compile();

    service = module.get<LikesService>(LikesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should throw NotFoundException when the post does not exist', async () => {
      // ARRANGE
      mockPostRepository.existsBy.mockResolvedValue(false);
      const dto: CreateLikeDto = { post_id: '99', user_id: '7' };

      // ACT + ASSERT
      await expect(service.create(dto)).rejects.toThrow(
        new NotFoundException('Post with id 99 not found'),
      );
      expect(mockPostRepository.existsBy).toHaveBeenCalledWith({ id: '99' });
      expect(mockLikesRepository.save).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when the user does not exist', async () => {
      // ARRANGE
      mockPostRepository.existsBy.mockResolvedValue(true);
      mockUserRepository.existsBy.mockResolvedValue(false);
      const dto: CreateLikeDto = { post_id: '100', user_id: '99' };

      // ACT + ASSERT
      await expect(service.create(dto)).rejects.toThrow(
        new NotFoundException('User with id 99 not found'),
      );
      expect(mockUserRepository.existsBy).toHaveBeenCalledWith({ id: '99' });
      expect(mockLikesRepository.save).not.toHaveBeenCalled();
    });

    it('should throw ConflictException when the user has already liked this post', async () => {
      // ARRANGE
      mockPostRepository.existsBy.mockResolvedValue(true);
      mockUserRepository.existsBy.mockResolvedValue(true);
      mockLikesRepository.findOne.mockResolvedValue(
        buildLike({ post_id: '100', user_id: '7' }),
      );

      const dto: CreateLikeDto = { post_id: '100', user_id: '7' };

      // ACT + ASSERT
      await expect(service.create(dto)).rejects.toThrow(
        new ConflictException('This user has already liked this post'),
      );
      expect(mockLikesRepository.findOne).toHaveBeenCalledWith({
        where: { post_id: '100', user_id: '7' },
      });
      expect(mockLikesRepository.save).not.toHaveBeenCalled();
    });

    it('should save like, notify author and return updated count when user likes another user post (SUP-61)', async () => {
      // ARRANGE
      const postAuthorId = '15';
      const likerId = '7';
      const mockPostObj = buildPost({ id: '100', user_id: postAuthorId });
      const mockLikerUser = buildUser({ id: likerId, username: 'superliker' });

      mockPostRepository.existsBy.mockResolvedValue(true);
      mockUserRepository.existsBy.mockResolvedValue(true);
      mockLikesRepository.findOne.mockResolvedValue(null);

      const entityCreated = {
        post: { id: '100' },
        user: { id: '7' },
      };
      mockLikesRepository.create.mockReturnValue(entityCreated);
      mockLikesRepository.save.mockResolvedValue(
        buildLike({ post: mockPostObj, user: mockLikerUser }),
      );

      mockPostRepository.findOneBy.mockResolvedValue(mockPostObj);
      mockUserRepository.findOneBy.mockResolvedValue(mockLikerUser);
      // notifyUser hace queries: 1 para ver si notify_likes está activo, 2 para insertar notificación
      mockLikesRepository.query
        .mockResolvedValueOnce([{ enabled: true }]) // respuesta a SELECT notify_likes
        .mockResolvedValueOnce([]); // respuesta a INSERT INTO Notifications

      mockLikesRepository.count.mockResolvedValue(12);

      const dto: CreateLikeDto = { post_id: '100', user_id: likerId };

      // ACT
      const result = await service.create(dto);

      // ASSERT
      expect(mockLikesRepository.create).toHaveBeenCalledWith(entityCreated);
      expect(mockLikesRepository.save).toHaveBeenCalledWith(entityCreated);
      expect(mockLikesRepository.query).toHaveBeenCalledWith(
        'SELECT "notify_likes" AS enabled FROM "User" WHERE id = $1',
        [postAuthorId],
      );
      expect(mockLikesRepository.query).toHaveBeenCalledWith(
        'INSERT INTO "Notifications"("user_id", "type", "reference_type", "reference_id", "message") VALUES ($1, $2, $3, $4, $5)',
        [postAuthorId, 'new_like', 'post', '100', 'superliker liked your post'],
      );
      expect(mockLikesRepository.count).toHaveBeenCalledWith({
        where: { post_id: '100' },
      });
      expect(result).toEqual({ liked: true, count: 12 });
    });

    it('should NOT notify author if author likes their own post (userId === actorId)', async () => {
      // ARRANGE
      const postAuthorId = '15';
      const mockPostObj = buildPost({ id: '100', user_id: postAuthorId });
      const mockLikerUser = buildUser({
        id: postAuthorId,
        username: 'owner_liker',
      });

      mockPostRepository.existsBy.mockResolvedValue(true);
      mockUserRepository.existsBy.mockResolvedValue(true);
      mockLikesRepository.findOne.mockResolvedValue(null);
      mockLikesRepository.create.mockReturnValue({});
      mockLikesRepository.save.mockResolvedValue({});
      mockPostRepository.findOneBy.mockResolvedValue(mockPostObj);
      mockUserRepository.findOneBy.mockResolvedValue(mockLikerUser);
      mockLikesRepository.count.mockResolvedValue(1);

      // ACT
      const result = await service.create({
        post_id: '100',
        user_id: postAuthorId,
      });

      // ASSERT
      expect(mockLikesRepository.query).not.toHaveBeenCalled();
      expect(result).toEqual({ liked: true, count: 1 });
    });
  });

  describe('remove', () => {
    it('should throw NotFoundException when the like does not exist', async () => {
      // ARRANGE
      mockLikesRepository.findOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.remove('100', '7')).rejects.toThrow(
        new NotFoundException('This user has not liked this post'),
      );
      expect(mockLikesRepository.findOne).toHaveBeenCalledWith({
        where: { post_id: '100', user_id: '7' },
      });
      expect(mockLikesRepository.remove).not.toHaveBeenCalled();
    });

    it('should remove the like and return updated count with liked: false', async () => {
      // ARRANGE
      const existingLike = buildLike({
        id: '50',
        post_id: '100',
        user_id: '7',
      });
      mockLikesRepository.findOne.mockResolvedValue(existingLike);
      mockLikesRepository.remove.mockResolvedValue(existingLike);
      mockLikesRepository.count.mockResolvedValue(5);

      // ACT
      const result = await service.remove('100', '7');

      // ASSERT
      expect(mockLikesRepository.remove).toHaveBeenCalledWith(existingLike);
      expect(mockLikesRepository.count).toHaveBeenCalledWith({
        where: { post_id: '100' },
      });
      expect(result).toEqual({ liked: false, count: 5 });
    });
  });

  describe('toggle', () => {
    it('should call remove when like already exists (SUP-61 toggle)', async () => {
      // ARRANGE
      mockPostRepository.existsBy.mockResolvedValue(true);
      mockUserRepository.existsBy.mockResolvedValue(true);
      const existingLike = buildLike({
        id: '50',
        post_id: '100',
        user_id: '7',
      });
      mockLikesRepository.findOne.mockResolvedValue(existingLike);
      mockLikesRepository.remove.mockResolvedValue(existingLike);
      mockLikesRepository.count.mockResolvedValue(4);

      const dto: CreateLikeDto = { post_id: '100', user_id: '7' };

      // ACT
      const result = await service.toggle(dto);

      // ASSERT
      expect(mockLikesRepository.remove).toHaveBeenCalledWith(existingLike);
      expect(result).toEqual({ liked: false, count: 4 });
    });

    it('should call create when like does not exist (SUP-61 toggle)', async () => {
      // ARRANGE
      mockPostRepository.existsBy.mockResolvedValue(true);
      mockUserRepository.existsBy.mockResolvedValue(true);
      mockLikesRepository.findOne.mockResolvedValue(null);

      const mockPostObj = buildPost({ id: '100', user_id: '15' });
      const mockLikerUser = buildUser({ id: '7', username: 'liker7' });
      mockPostRepository.findOneBy.mockResolvedValue(mockPostObj);
      mockUserRepository.findOneBy.mockResolvedValue(mockLikerUser);
      mockLikesRepository.create.mockReturnValue({});
      mockLikesRepository.save.mockResolvedValue({});
      mockLikesRepository.query.mockResolvedValue([{ enabled: false }]); // no notifica
      mockLikesRepository.count.mockResolvedValue(5);

      const dto: CreateLikeDto = { post_id: '100', user_id: '7' };

      // ACT
      const result = await service.toggle(dto);

      // ASSERT
      expect(mockLikesRepository.save).toHaveBeenCalled();
      expect(result).toEqual({ liked: true, count: 5 });
    });
  });

  describe('countByPost', () => {
    it('should call repository.count with post_id', async () => {
      // ARRANGE
      mockLikesRepository.count.mockResolvedValue(42);

      // ACT
      const count = await service.countByPost('100');

      // ASSERT
      expect(mockLikesRepository.count).toHaveBeenCalledWith({
        where: { post_id: '100' },
      });
      expect(count).toBe(42);
    });
  });

  describe('findAllByPost', () => {
    it('should throw NotFoundException when the post does not exist', async () => {
      // ARRANGE
      mockPostRepository.existsBy.mockResolvedValue(false);

      // ACT + ASSERT
      await expect(service.findAllByPost('99')).rejects.toThrow(
        new NotFoundException('Post with id 99 not found'),
      );
      expect(mockLikesRepository.createQueryBuilder).not.toHaveBeenCalled();
    });

    it('should return count and list of likes ordered by created_at DESC', async () => {
      // ARRANGE
      mockPostRepository.existsBy.mockResolvedValue(true);
      const mockLikesList = [
        buildLike({ id: '1', post_id: '100', user_id: '10' }),
        buildLike({ id: '2', post_id: '100', user_id: '20' }),
      ];
      mockQueryBuilder.getMany.mockResolvedValue(mockLikesList);

      // ACT
      const result = await service.findAllByPost('100');

      // ASSERT
      expect(mockLikesRepository.createQueryBuilder).toHaveBeenCalledWith('l');
      expect(mockQueryBuilder.leftJoin).toHaveBeenCalledWith('l.user', 'u');
      expect(mockQueryBuilder.addSelect).toHaveBeenCalledWith([
        'u.id',
        'u.username',
        'u.picture',
      ]);
      expect(mockQueryBuilder.where).toHaveBeenCalledWith(
        'l.post_id = :postId',
        {
          postId: '100',
        },
      );
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'l.created_at',
        'DESC',
      );
      expect(result).toEqual({ count: 2, likes: mockLikesList });
    });
  });
});
