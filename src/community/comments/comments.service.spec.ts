import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { In, IsNull } from 'typeorm';

import { Comments } from '../../entities/comments.entity';
import { GroupMembers } from '../../entities/groupmembers.entity';
import { Post } from '../../entities/post.entity';
import { User, UserStatus } from '../../entities/user.entity';

import { CommentsService } from './comments.service';
import { CreateCommentDto } from './dto/create-comment.dto';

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
  role: {
    id: '1',
    created_at: new Date('2026-01-01T00:00:00.000Z'),
    role_name: 'user',
    users: [],
    role_permissions: [],
  },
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
  description: 'Post con comentarios',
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

const buildComment = (overrides: Partial<Comments> = {}): Comments => ({
  id: '500',
  created_at: new Date('2026-01-01T00:00:00.000Z'),
  post_id: '100',
  user_id: '7',
  parent_comment_id: null,
  content: 'Excelente auto hermano',
  post: buildPost({ id: '100' }),
  user: buildUser({ id: '7', username: 'car_enthusiast' }),
  parent_comment: null,
  replies: [],
  ...overrides,
});

describe('CommentsService', () => {
  let service: CommentsService;

  const mockCommentsRepository = {
    findOneBy: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    query: jest.fn(),
  };

  const mockPostRepository = {
    findOneBy: jest.fn(),
    existsBy: jest.fn(),
  };

  const mockUserRepository = {
    existsBy: jest.fn(),
  };

  const mockGroupMembersRepository = {
    existsBy: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommentsService,
        {
          provide: getRepositoryToken(Comments),
          useValue: mockCommentsRepository,
        },
        { provide: getRepositoryToken(Post), useValue: mockPostRepository },
        { provide: getRepositoryToken(User), useValue: mockUserRepository },
        {
          provide: getRepositoryToken(GroupMembers),
          useValue: mockGroupMembersRepository,
        },
      ],
    }).compile();

    service = module.get<CommentsService>(CommentsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should throw NotFoundException when the post does not exist', async () => {
      // ARRANGE
      mockPostRepository.findOneBy.mockResolvedValue(null);
      const dto: CreateCommentDto = {
        post_id: '99',
        user_id: '7',
        content: 'Comentario',
      };

      // ACT + ASSERT
      await expect(service.create(dto)).rejects.toThrow(
        new NotFoundException('Post with id 99 not found'),
      );
      expect(mockPostRepository.findOneBy).toHaveBeenCalledWith({ id: '99' });
      expect(mockCommentsRepository.save).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when the user does not exist', async () => {
      // ARRANGE
      mockPostRepository.findOneBy.mockResolvedValue(buildPost({ id: '100' }));
      mockUserRepository.existsBy.mockResolvedValue(false);
      const dto: CreateCommentDto = {
        post_id: '100',
        user_id: '99',
        content: 'Comentario',
      };

      // ACT + ASSERT
      await expect(service.create(dto)).rejects.toThrow(
        new NotFoundException('User with id 99 not found'),
      );
      expect(mockUserRepository.existsBy).toHaveBeenCalledWith({ id: '99' });
      expect(mockCommentsRepository.save).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException when commenting in a group post and user is not a member (SUP-73)', async () => {
      // ARRANGE
      const groupPost = buildPost({ id: '100', group_id: '44' });
      mockPostRepository.findOneBy.mockResolvedValue(groupPost);
      mockUserRepository.existsBy.mockResolvedValue(true);
      mockGroupMembersRepository.existsBy.mockResolvedValue(false); // No es miembro

      const dto: CreateCommentDto = {
        post_id: '100',
        user_id: '7',
        content: 'Comentario en grupo',
      };

      // ACT + ASSERT
      await expect(service.create(dto)).rejects.toThrow(
        new ForbiddenException('You must be a group member to participate'),
      );
      expect(mockGroupMembersRepository.existsBy).toHaveBeenCalledWith({
        group_id: '44',
        user_id: '7',
      });
      expect(mockCommentsRepository.save).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when parent_comment_id is specified but does not exist (SUP-63)', async () => {
      // ARRANGE
      mockPostRepository.findOneBy.mockResolvedValue(buildPost({ id: '100' }));
      mockUserRepository.existsBy.mockResolvedValue(true);
      mockCommentsRepository.findOneBy.mockResolvedValue(null); // Parent no existe

      const dto: CreateCommentDto = {
        post_id: '100',
        user_id: '7',
        parent_comment_id: '888',
        content: 'Respuesta',
      };

      // ACT + ASSERT
      await expect(service.create(dto)).rejects.toThrow(
        new NotFoundException('Comment with id 888 not found'),
      );
      expect(mockCommentsRepository.findOneBy).toHaveBeenCalledWith({
        id: '888',
      });
      expect(mockCommentsRepository.save).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException when replying to a comment from a different post (SUP-63)', async () => {
      // ARRANGE
      const post = buildPost({ id: '100' });
      const commentOnOtherPost = buildComment({ id: '222', post_id: '999' }); // Diferente post
      mockPostRepository.findOneBy.mockResolvedValue(post);
      mockUserRepository.existsBy.mockResolvedValue(true);
      mockCommentsRepository.findOneBy.mockResolvedValue(commentOnOtherPost);

      const dto: CreateCommentDto = {
        post_id: '100',
        user_id: '7',
        parent_comment_id: '222',
        content: 'Respuesta cruzada',
      };

      // ACT + ASSERT
      await expect(service.create(dto)).rejects.toThrow(
        new BadRequestException(
          'You can only reply to comments on the same post',
        ),
      );
      expect(mockCommentsRepository.save).not.toHaveBeenCalled();
    });

    it('should create a root comment and notify post author when author has notify_comments enabled (SUP-62)', async () => {
      // ARRANGE
      const postAuthorId = '15';
      const commenterId = '7';
      const mockPostObj = buildPost({ id: '100', user_id: postAuthorId });
      mockPostRepository.findOneBy.mockResolvedValue(mockPostObj);
      mockUserRepository.existsBy.mockResolvedValue(true);

      const dto: CreateCommentDto = {
        post_id: '100',
        user_id: commenterId,
        content: 'Muy buen proyecto',
      };

      const entityCreated = {
        post_id: '100',
        user_id: commenterId,
        content: 'Muy buen proyecto',
      };
      const entitySaved = buildComment({
        id: '500',
        ...entityCreated,
      });

      mockCommentsRepository.create.mockReturnValue(entityCreated);
      mockCommentsRepository.save.mockResolvedValue(entitySaved);
      mockCommentsRepository.findOne.mockResolvedValue(entitySaved); // Para findOne(saved.id)

      // notifyUser
      mockCommentsRepository.query
        .mockResolvedValueOnce([{ enabled: true }]) // SELECT notify_comments
        .mockResolvedValueOnce([]); // INSERT Notifications

      // ACT
      const result = await service.create(dto);

      // ASSERT
      expect(mockCommentsRepository.create).toHaveBeenCalledWith(dto);
      expect(mockCommentsRepository.save).toHaveBeenCalledWith(entityCreated);
      expect(mockCommentsRepository.query).toHaveBeenCalledWith(
        'SELECT "notify_comments" AS enabled FROM "User" WHERE id = $1',
        [postAuthorId],
      );
      expect(mockCommentsRepository.query).toHaveBeenCalledWith(
        'INSERT INTO "Notifications"("user_id", "type", "reference_type", "reference_id", "message") VALUES ($1, $2, $3, $4, $5)',
        [
          postAuthorId,
          'new_comment',
          'post',
          '100',
          'car_enthusiast commented on your post',
        ],
      );
      expect(result).toEqual(entitySaved);
    });

    it('should create reply to comment in same post (SUP-63)', async () => {
      // ARRANGE
      const post = buildPost({ id: '100', user_id: '15' });
      const parentComment = buildComment({ id: '500', post_id: '100' });
      mockPostRepository.findOneBy.mockResolvedValue(post);
      mockUserRepository.existsBy.mockResolvedValue(true);
      mockCommentsRepository.findOneBy.mockResolvedValue(parentComment);

      const dto: CreateCommentDto = {
        post_id: '100',
        user_id: '7',
        parent_comment_id: '500',
        content: 'Concuerdo totalmente',
      };

      const entitySaved = buildComment({ id: '501', ...dto });
      mockCommentsRepository.create.mockReturnValue(dto);
      mockCommentsRepository.save.mockResolvedValue(entitySaved);
      mockCommentsRepository.findOne.mockResolvedValue(entitySaved);
      mockCommentsRepository.query.mockResolvedValue([{ enabled: false }]); // autor con notificaciones apagadas

      // ACT
      const result = await service.create(dto);

      // ASSERT
      expect(mockCommentsRepository.create).toHaveBeenCalledWith(dto);
      expect(result).toEqual(entitySaved);
    });

    it('should NOT notify author if commenter is the author of the post (userId === actorId)', async () => {
      // ARRANGE
      const authorId = '15';
      const post = buildPost({ id: '100', user_id: authorId });
      mockPostRepository.findOneBy.mockResolvedValue(post);
      mockUserRepository.existsBy.mockResolvedValue(true);

      const dto: CreateCommentDto = {
        post_id: '100',
        user_id: authorId,
        content: 'Mi propio comentario',
      };

      const entitySaved = buildComment({ id: '502', ...dto });
      mockCommentsRepository.create.mockReturnValue(dto);
      mockCommentsRepository.save.mockResolvedValue(entitySaved);
      mockCommentsRepository.findOne.mockResolvedValue(entitySaved);

      // ACT
      await service.create(dto);

      // ASSERT
      expect(mockCommentsRepository.query).not.toHaveBeenCalled();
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
      expect(mockCommentsRepository.find).not.toHaveBeenCalled();
    });

    it('should return only root comments ordered by created_at ASC with nested replies and user relations (SUP-62)', async () => {
      // ARRANGE
      mockPostRepository.existsBy.mockResolvedValue(true);
      const rootComments = [
        buildComment({ id: '1', parent_comment_id: null }),
        buildComment({ id: '2', parent_comment_id: null }),
      ];
      mockCommentsRepository.find.mockResolvedValue(rootComments);

      // ACT
      const result = await service.findAllByPost('100');

      // ASSERT
      expect(mockCommentsRepository.find).toHaveBeenCalledWith({
        where: { post_id: '100', parent_comment_id: IsNull() },
        relations: { user: true, replies: { user: true } },
        order: { created_at: 'ASC' },
      });
      expect(result).toEqual(rootComments);
    });
  });

  describe('findOne', () => {
    it('should throw NotFoundException when comment does not exist', async () => {
      // ARRANGE
      mockCommentsRepository.findOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.findOne('999')).rejects.toThrow(
        new NotFoundException('Comment with id 999 not found'),
      );
      expect(mockCommentsRepository.findOne).toHaveBeenCalledWith({
        where: { id: '999' },
        relations: { user: true, replies: { user: true } },
      });
    });

    it('should return comment with user and replies when it exists', async () => {
      // ARRANGE
      const comment = buildComment({ id: '500' });
      mockCommentsRepository.findOne.mockResolvedValue(comment);

      // ACT
      const result = await service.findOne('500');

      // ASSERT
      expect(result).toEqual(comment);
    });
  });

  describe('update', () => {
    it('should throw NotFoundException when comment does not exist', async () => {
      // ARRANGE
      mockCommentsRepository.findOne.mockResolvedValue(null);
      const currentUser = buildUser({ id: '7' });

      // ACT + ASSERT
      await expect(
        service.update('500', { content: 'Texto nuevo' }, currentUser),
      ).rejects.toThrow(NotFoundException);
      expect(mockCommentsRepository.update).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException when user is not the author of the comment', async () => {
      // ARRANGE
      const authorId = '7';
      const intruderId = '99';
      const comment = buildComment({ id: '500', user_id: authorId });
      mockCommentsRepository.findOne.mockResolvedValue(comment);
      const currentUser = buildUser({ id: intruderId });

      // ACT + ASSERT
      await expect(
        service.update('500', { content: 'Texto nuevo' }, currentUser),
      ).rejects.toThrow(
        new ForbiddenException('Only the owner can perform this action'),
      );
      expect(mockCommentsRepository.update).not.toHaveBeenCalled();
    });

    it('should update content and return updated comment when user is author and DTO has fields', async () => {
      // ARRANGE
      const authorId = '7';
      const oldComment = buildComment({
        id: '500',
        user_id: authorId,
        content: 'Texto viejo',
      });
      const updatedComment = buildComment({
        id: '500',
        user_id: authorId,
        content: 'Texto nuevo',
      });
      const currentUser = buildUser({ id: authorId });

      mockCommentsRepository.findOne
        .mockResolvedValueOnce(oldComment)
        .mockResolvedValueOnce(updatedComment);

      // ACT
      const result = await service.update(
        '500',
        { content: 'Texto nuevo' },
        currentUser,
      );

      // ASSERT
      expect(mockCommentsRepository.update).toHaveBeenCalledWith('500', {
        content: 'Texto nuevo',
      });
      expect(result).toEqual(updatedComment);
    });

    it('should not call repository.update when updateCommentDto is empty', async () => {
      // ARRANGE
      const authorId = '7';
      const comment = buildComment({ id: '500', user_id: authorId });
      const currentUser = buildUser({ id: authorId });
      mockCommentsRepository.findOne.mockResolvedValue(comment);

      // ACT
      const result = await service.update('500', {}, currentUser);

      // ASSERT
      expect(mockCommentsRepository.update).not.toHaveBeenCalled();
      expect(result).toEqual(comment);
    });
  });

  describe('remove', () => {
    it('should throw NotFoundException when comment does not exist', async () => {
      // ARRANGE
      mockCommentsRepository.findOne.mockResolvedValue(null);
      const currentUser = buildUser({ id: '7' });

      // ACT + ASSERT
      await expect(service.remove('500', currentUser)).rejects.toThrow(
        NotFoundException,
      );
      expect(mockCommentsRepository.delete).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException when user is not author and lacks moderate_content permission', async () => {
      // ARRANGE
      const authorId = '7';
      const otherUserId = '99';
      const comment = buildComment({ id: '500', user_id: authorId });
      mockCommentsRepository.findOne.mockResolvedValue(comment);
      const currentUser = buildUser({ id: otherUserId });

      // ACT + ASSERT
      await expect(service.remove('500', currentUser)).rejects.toThrow(
        new ForbiddenException('Only the owner can perform this action'),
      );
      expect(mockCommentsRepository.delete).not.toHaveBeenCalled();
    });

    it('should delete a comment without replies (single level while loop)', async () => {
      // ARRANGE
      const authorId = '7';
      const comment = buildComment({ id: '500', user_id: authorId });
      mockCommentsRepository.findOne.mockResolvedValue(comment);
      mockCommentsRepository.find.mockResolvedValueOnce([]); // No tiene hijos
      mockCommentsRepository.delete.mockResolvedValue({ affected: 1 });
      const currentUser = buildUser({ id: authorId });

      // ACT
      const result = await service.remove('500', currentUser);

      // ASSERT
      expect(mockCommentsRepository.find).toHaveBeenCalledWith({
        where: { parent_comment_id: In(['500']) },
        select: { id: true },
      });
      expect(mockCommentsRepository.delete).toHaveBeenCalledWith({
        id: In(['500']),
      });
      expect(result).toEqual({ deleted: true });
    });

    it('should recursively find and delete all nested replies and descendants (multilevel while loop)', async () => {
      // ARRANGE
      const authorId = '7';
      const comment = buildComment({ id: '500', user_id: authorId });
      mockCommentsRepository.findOne.mockResolvedValue(comment);

      // Bucle nivel por nivel:
      // Nivel 1 (hijos de 500): 501, 502
      // Nivel 2 (hijos de 501, 502): 503
      // Nivel 3 (hijos de 503): [] fin del while
      mockCommentsRepository.find
        .mockResolvedValueOnce([{ id: '501' }, { id: '502' }])
        .mockResolvedValueOnce([{ id: '503' }])
        .mockResolvedValueOnce([]);

      mockCommentsRepository.delete.mockResolvedValue({ affected: 4 });
      const currentUser = buildUser({ id: authorId });

      // ACT
      const result = await service.remove('500', currentUser);

      // ASSERT
      expect(mockCommentsRepository.find).toHaveBeenNthCalledWith(1, {
        where: { parent_comment_id: In(['500']) },
        select: { id: true },
      });
      expect(mockCommentsRepository.find).toHaveBeenNthCalledWith(2, {
        where: { parent_comment_id: In(['501', '502']) },
        select: { id: true },
      });
      expect(mockCommentsRepository.find).toHaveBeenNthCalledWith(3, {
        where: { parent_comment_id: In(['503']) },
        select: { id: true },
      });
      expect(mockCommentsRepository.delete).toHaveBeenCalledWith({
        id: In(['500', '501', '502', '503']),
      });
      expect(result).toEqual({ deleted: true });
    });

    it('should delete comment when user is a moderator with moderate_content permission', async () => {
      // ARRANGE
      const authorId = '7';
      const comment = buildComment({ id: '500', user_id: authorId });
      mockCommentsRepository.findOne.mockResolvedValue(comment);
      mockCommentsRepository.find.mockResolvedValueOnce([]);
      mockCommentsRepository.delete.mockResolvedValue({ affected: 1 });

      const moderatorUser = buildUser({
        id: '99',
        role: {
          id: '2',
          created_at: new Date(),
          role_name: 'admin',
          users: [],
          role_permissions: [
            {
              id: '1',
              role_id: '2',
              permission_id: '5',
              role: null as any,
              permission: {
                id: '5',
                code: 'moderate_content',
                description: 'Permite moderar contenido',
                role_permissions: [],
              },
            },
          ],
        },
      });

      // ACT
      const result = await service.remove('500', moderatorUser);

      // ASSERT
      expect(mockCommentsRepository.delete).toHaveBeenCalledWith({
        id: In(['500']),
      });
      expect(result).toEqual({ deleted: true });
    });
  });
});
