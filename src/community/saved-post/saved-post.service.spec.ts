import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { Post } from '../../entities/post.entity';
import { SavedPost } from '../../entities/savedpost.entity';
import { User, UserStatus } from '../../entities/user.entity';

import { CreateSavedPostDto } from './dto/create-saved-post.dto';
import { SavedPostService } from './saved-post.service';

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
  user_id: '7',
  description: 'Publicación para guardar',
  car_id: null,
  group_id: null,
  user: buildUser({ id: '7' }),
  car: null,
  group: null,
  media: [],
  likes: [],
  comments: [],
  saved_posts: [],
  ...overrides,
});

const buildSavedPost = (overrides: Partial<SavedPost> = {}): SavedPost => ({
  id: '50',
  created_at: new Date('2026-01-01T00:00:00.000Z'),
  user_id: '7',
  post_id: '100',
  user: buildUser({ id: '7' }),
  post: buildPost({ id: '100' }),
  ...overrides,
});

describe('SavedPostService', () => {
  let service: SavedPostService;

  const mockQueryBuilder = {
    innerJoinAndSelect: jest.fn().mockReturnThis(),
    leftJoin: jest.fn().mockReturnThis(),
    addSelect: jest.fn().mockReturnThis(),
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    getMany: jest.fn(),
  };

  const mockSavedPostRepository = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
    createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
  };

  const mockPostRepository = {
    existsBy: jest.fn(),
  };

  const mockUserRepository = {
    existsBy: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    mockSavedPostRepository.createQueryBuilder.mockReturnValue(
      mockQueryBuilder,
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SavedPostService,
        {
          provide: getRepositoryToken(SavedPost),
          useValue: mockSavedPostRepository,
        },
        { provide: getRepositoryToken(Post), useValue: mockPostRepository },
        { provide: getRepositoryToken(User), useValue: mockUserRepository },
      ],
    }).compile();

    service = module.get<SavedPostService>(SavedPostService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should throw NotFoundException when the post does not exist', async () => {
      // ARRANGE
      mockPostRepository.existsBy.mockResolvedValue(false);
      const dto: CreateSavedPostDto = { post_id: '99', user_id: '7' };

      // ACT + ASSERT
      await expect(service.create(dto)).rejects.toThrow(
        new NotFoundException('Post with id 99 not found'),
      );
      expect(mockPostRepository.existsBy).toHaveBeenCalledWith({ id: '99' });
      expect(mockSavedPostRepository.create).not.toHaveBeenCalled();
      expect(mockSavedPostRepository.save).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when the user does not exist', async () => {
      // ARRANGE
      mockPostRepository.existsBy.mockResolvedValue(true);
      mockUserRepository.existsBy.mockResolvedValue(false);
      const dto: CreateSavedPostDto = { post_id: '100', user_id: '99' };

      // ACT + ASSERT
      await expect(service.create(dto)).rejects.toThrow(
        new NotFoundException('User with id 99 not found'),
      );
      expect(mockUserRepository.existsBy).toHaveBeenCalledWith({ id: '99' });
      expect(mockSavedPostRepository.create).not.toHaveBeenCalled();
      expect(mockSavedPostRepository.save).not.toHaveBeenCalled();
    });

    it('should throw ConflictException when the post is already saved by this user', async () => {
      // ARRANGE
      mockPostRepository.existsBy.mockResolvedValue(true);
      mockUserRepository.existsBy.mockResolvedValue(true);
      mockSavedPostRepository.findOne.mockResolvedValue(
        buildSavedPost({ user_id: '7', post_id: '100' }),
      );

      const dto: CreateSavedPostDto = { post_id: '100', user_id: '7' };

      // ACT + ASSERT
      await expect(service.create(dto)).rejects.toThrow(
        new ConflictException('This post is already saved'),
      );
      expect(mockSavedPostRepository.findOne).toHaveBeenCalledWith({
        where: { user_id: '7', post_id: '100' },
      });
      expect(mockSavedPostRepository.create).not.toHaveBeenCalled();
      expect(mockSavedPostRepository.save).not.toHaveBeenCalled();
    });

    it('should save the post and return { saved: true } when valid (SUP-66)', async () => {
      // ARRANGE
      mockPostRepository.existsBy.mockResolvedValue(true);
      mockUserRepository.existsBy.mockResolvedValue(true);
      mockSavedPostRepository.findOne.mockResolvedValue(null);

      const dto: CreateSavedPostDto = { post_id: '100', user_id: '7' };
      const entityCreated = {
        user: { id: '7' },
        post: { id: '100' },
      };
      const entitySaved = buildSavedPost({
        id: '50',
        user_id: '7',
        post_id: '100',
      });

      mockSavedPostRepository.create.mockReturnValue(entityCreated);
      mockSavedPostRepository.save.mockResolvedValue(entitySaved);

      // ACT
      const result = await service.create(dto);

      // ASSERT
      expect(mockSavedPostRepository.create).toHaveBeenCalledWith(
        entityCreated,
      );
      expect(mockSavedPostRepository.save).toHaveBeenCalledWith(entityCreated);
      expect(result).toEqual({ saved: true });
    });
  });

  describe('findAllByUser', () => {
    it('should construct query builder with joins and return saved posts ordered by created_at DESC', async () => {
      // ARRANGE
      const userId = '7';
      const mockSavedPosts = [
        buildSavedPost({ id: '1', user_id: userId }),
        buildSavedPost({ id: '2', user_id: userId }),
      ];
      mockQueryBuilder.getMany.mockResolvedValue(mockSavedPosts);

      // ACT
      const result = await service.findAllByUser(userId);

      // ASSERT
      expect(mockSavedPostRepository.createQueryBuilder).toHaveBeenCalledWith(
        'sp',
      );
      expect(mockQueryBuilder.innerJoinAndSelect).toHaveBeenCalledWith(
        'sp.post',
        'p',
      );
      expect(mockQueryBuilder.leftJoin).toHaveBeenCalledWith('p.user', 'u');
      expect(mockQueryBuilder.addSelect).toHaveBeenCalledWith([
        'u.id',
        'u.username',
        'u.picture',
      ]);
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith(
        'p.media',
        'm',
      );
      expect(mockQueryBuilder.where).toHaveBeenCalledWith(
        'sp.user_id = :userId',
        { userId },
      );
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'sp.created_at',
        'DESC',
      );
      expect(mockQueryBuilder.getMany).toHaveBeenCalled();
      expect(result).toEqual(mockSavedPosts);
    });
  });

  describe('remove', () => {
    it('should throw NotFoundException when the post is not in saved posts', async () => {
      // ARRANGE
      mockSavedPostRepository.findOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.remove('7', '100')).rejects.toThrow(
        new NotFoundException('This post is not in your saved posts'),
      );
      expect(mockSavedPostRepository.findOne).toHaveBeenCalledWith({
        where: { user_id: '7', post_id: '100' },
      });
      expect(mockSavedPostRepository.remove).not.toHaveBeenCalled();
    });

    it('should remove the saved post and return { saved: false } (SUP-66)', async () => {
      // ARRANGE
      const existingSavedPost = buildSavedPost({
        id: '50',
        user_id: '7',
        post_id: '100',
      });
      mockSavedPostRepository.findOne.mockResolvedValue(existingSavedPost);
      mockSavedPostRepository.remove.mockResolvedValue(existingSavedPost);

      // ACT
      const result = await service.remove('7', '100');

      // ASSERT
      expect(mockSavedPostRepository.remove).toHaveBeenCalledWith(
        existingSavedPost,
      );
      expect(result).toEqual({ saved: false });
    });
  });
});
