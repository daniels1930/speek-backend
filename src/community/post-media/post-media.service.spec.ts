import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { Post } from '../../entities/post.entity';
import { PostMedia, PostMediaType } from '../../entities/postmedia.entity';
import { User, UserStatus } from '../../entities/user.entity';

import { CreatePostMediaDto } from './dto/create-post-media.dto';
import { PostMediaService } from './post-media.service';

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
  description: 'Publicación de prueba con fotos',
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

const buildPostMedia = (overrides: Partial<PostMedia> = {}): PostMedia => ({
  id: '50',
  post_id: '100',
  media_url: 'https://cdn.speek.com/photos/turbo.jpg',
  media_type: PostMediaType.Photo,
  post: buildPost(),
  ...overrides,
});

describe('PostMediaService', () => {
  let service: PostMediaService;

  const mockPostMediaRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    remove: jest.fn(),
  };

  const mockPostRepository = {
    findOne: jest.fn(),
    existsBy: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PostMediaService,
        {
          provide: getRepositoryToken(PostMedia),
          useValue: mockPostMediaRepository,
        },
        { provide: getRepositoryToken(Post), useValue: mockPostRepository },
      ],
    }).compile();

    service = module.get<PostMediaService>(PostMediaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should throw NotFoundException when the post does not exist', async () => {
      // ARRANGE
      mockPostRepository.findOne.mockResolvedValue(null);
      const dto: CreatePostMediaDto = {
        post_id: '99',
        user_id: '7',
        media_url: 'https://cdn.speek.com/img.jpg',
        media_type: PostMediaType.Photo,
      };

      // ACT + ASSERT
      await expect(service.create(dto)).rejects.toThrow(
        new NotFoundException('Post with id 99 not found'),
      );
      expect(mockPostRepository.findOne).toHaveBeenCalledWith({
        where: { id: '99' },
      });
      expect(mockPostMediaRepository.create).not.toHaveBeenCalled();
      expect(mockPostMediaRepository.save).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException when user is not the author of the post', async () => {
      // ARRANGE
      const postAuthorId = '7';
      const intruderId = '99';
      const existingPost = buildPost({ id: '100', user_id: postAuthorId });
      mockPostRepository.findOne.mockResolvedValue(existingPost);

      const dto: CreatePostMediaDto = {
        post_id: '100',
        user_id: intruderId,
        media_url: 'https://cdn.speek.com/img.jpg',
        media_type: PostMediaType.Photo,
      };

      // ACT + ASSERT
      await expect(service.create(dto)).rejects.toThrow(
        new ForbiddenException('Only the author can add media to this post'),
      );
      expect(mockPostMediaRepository.create).not.toHaveBeenCalled();
      expect(mockPostMediaRepository.save).not.toHaveBeenCalled();
    });

    it('should create and save media when the user is the author of the post (SUP-59)', async () => {
      // ARRANGE
      const authorId = '7';
      const existingPost = buildPost({ id: '100', user_id: authorId });
      mockPostRepository.findOne.mockResolvedValue(existingPost);

      const dto: CreatePostMediaDto = {
        post_id: '100',
        user_id: authorId,
        media_url: 'https://cdn.speek.com/photos/exhaust.mp4',
        media_type: PostMediaType.Video,
      };

      const entityCreated = {
        media_url: 'https://cdn.speek.com/photos/exhaust.mp4',
        media_type: PostMediaType.Video,
        post: { id: '100' },
      };
      const entitySaved = buildPostMedia({
        id: '77',
        media_url: entityCreated.media_url,
        media_type: entityCreated.media_type,
        post: buildPost({ id: '100' }),
      });

      mockPostMediaRepository.create.mockReturnValue(entityCreated);
      mockPostMediaRepository.save.mockResolvedValue(entitySaved);

      // ACT
      const result = await service.create(dto);

      // ASSERT
      expect(mockPostMediaRepository.create).toHaveBeenCalledWith(
        entityCreated,
      );
      expect(mockPostMediaRepository.save).toHaveBeenCalledWith(entityCreated);
      expect(result).toEqual(entitySaved);
    });
  });

  describe('findAllByPost', () => {
    it('should throw NotFoundException when the post does not exist', async () => {
      // ARRANGE
      mockPostRepository.existsBy.mockResolvedValue(false);

      // ACT + ASSERT
      await expect(service.findAllByPost('999')).rejects.toThrow(
        new NotFoundException('Post with id 999 not found'),
      );
      expect(mockPostRepository.existsBy).toHaveBeenCalledWith({ id: '999' });
      expect(mockPostMediaRepository.find).not.toHaveBeenCalled();
    });

    it('should return all media of the post ordered by id ASC when post exists', async () => {
      // ARRANGE
      mockPostRepository.existsBy.mockResolvedValue(true);
      const mockMediaList = [
        buildPostMedia({ id: '1', media_url: 'https://cdn.speek.com/1.jpg' }),
        buildPostMedia({ id: '2', media_url: 'https://cdn.speek.com/2.jpg' }),
      ];
      mockPostMediaRepository.find.mockResolvedValue(mockMediaList);

      // ACT
      const result = await service.findAllByPost('100');

      // ASSERT
      expect(mockPostRepository.existsBy).toHaveBeenCalledWith({ id: '100' });
      expect(mockPostMediaRepository.find).toHaveBeenCalledWith({
        where: { post_id: '100' },
        order: { id: 'ASC' },
      });
      expect(result).toEqual(mockMediaList);
    });
  });

  describe('remove', () => {
    it('should throw NotFoundException when media does not exist', async () => {
      // ARRANGE
      mockPostMediaRepository.findOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.remove('55', '7')).rejects.toThrow(
        new NotFoundException('Media with id 55 not found'),
      );
      expect(mockPostMediaRepository.findOne).toHaveBeenCalledWith({
        where: { id: '55' },
        relations: { post: true },
      });
      expect(mockPostMediaRepository.remove).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException when user is not the author of the parent post', async () => {
      // ARRANGE
      const postAuthorId = '7';
      const intruderId = '99';
      const media = buildPostMedia({
        id: '55',
        post: buildPost({ id: '100', user_id: postAuthorId }),
      });
      mockPostMediaRepository.findOne.mockResolvedValue(media);

      // ACT + ASSERT
      await expect(service.remove('55', intruderId)).rejects.toThrow(
        new ForbiddenException(
          'Only the author can remove media from this post',
        ),
      );
      expect(mockPostMediaRepository.remove).not.toHaveBeenCalled();
    });

    it('should remove media when the user is the author of the parent post', async () => {
      // ARRANGE
      const authorId = '7';
      const media = buildPostMedia({
        id: '55',
        post: buildPost({ id: '100', user_id: authorId }),
      });
      mockPostMediaRepository.findOne.mockResolvedValue(media);
      mockPostMediaRepository.remove.mockResolvedValue(media);

      // ACT
      const result = await service.remove('55', authorId);

      // ASSERT
      expect(mockPostMediaRepository.remove).toHaveBeenCalledWith(media);
      expect(result).toEqual({ deleted: true });
    });
  });
});
