import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { In, IsNull, Not } from 'typeorm';

import { Car, CarType } from '../../entities/car.entity';
import { Comments } from '../../entities/comments.entity';
import { Group } from '../../entities/group.entity';
import { GroupMembers } from '../../entities/groupmembers.entity';
import { Likes } from '../../entities/likes.entity';
import { Post } from '../../entities/post.entity';
import { PostMedia } from '../../entities/postmedia.entity';
import { SavedPost } from '../../entities/savedpost.entity';
import { User, UserStatus } from '../../entities/user.entity';

import { CreatePostDto } from './dto/create-post.dto';
import { PostService } from './post.service';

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

const buildCar = (overrides: Partial<Car> = {}): Car => ({
  id: '10',
  created_at: new Date('2026-01-01T00:00:00.000Z'),
  user_id: '7',
  garage_id: null,
  name: 'Mi Nave',
  description: 'Auto veloz',
  type: CarType.Carro,
  brand: 'Toyota',
  model: 'Supra',
  generation: 'A80',
  year: 1998,
  color: 'Rojo',
  motor: '2JZ-GTE',
  potence: '320 HP',
  transmission: 'Manual',
  traction: 'RWD',
  kilometraje: 50000,
  photo: null,
  is_principal: true,
  user: null as any,
  garage: null,
  photos: [],
  modifications: [],
  questions: [],
  posts: [],
  saved_cars: [],
  ...overrides,
});

const buildPost = (overrides: Partial<Post> = {}): Post => ({
  id: '100',
  created_at: new Date('2026-01-01T00:00:00.000Z'),
  user_id: '7',
  description: 'Primer post',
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

describe('PostService', () => {
  let service: PostService;

  const mockManager = {
    delete: jest.fn(),
  };

  const mockPostRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findAndCount: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    manager: {
      transaction: jest
        .fn()
        .mockImplementation(
          async (cb: (manager: typeof mockManager) => Promise<any>) =>
            cb(mockManager),
        ),
    },
  };

  const mockUserRepository = {
    existsBy: jest.fn(),
  };

  const mockCarRepository = {
    findOneBy: jest.fn(),
    existsBy: jest.fn(),
  };

  const mockGroupRepository = {
    existsBy: jest.fn(),
  };

  const mockGroupMembersRepository = {
    existsBy: jest.fn(),
  };

  const mockLikesRepository = {
    find: jest.fn(),
  };

  const mockCommentsRepository = {
    find: jest.fn(),
  };

  const originalEnv = process.env;

  beforeEach(async () => {
    jest.clearAllMocks();
    process.env = { ...originalEnv };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PostService,
        { provide: getRepositoryToken(Post), useValue: mockPostRepository },
        { provide: getRepositoryToken(User), useValue: mockUserRepository },
        { provide: getRepositoryToken(Car), useValue: mockCarRepository },
        { provide: getRepositoryToken(Group), useValue: mockGroupRepository },
        {
          provide: getRepositoryToken(GroupMembers),
          useValue: mockGroupMembersRepository,
        },
        { provide: getRepositoryToken(Likes), useValue: mockLikesRepository },
        { provide: getRepositoryToken(Comments), useValue: mockCommentsRepository },
      ],
    }).compile();

    service = module.get<PostService>(PostService);
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should throw NotFoundException when author user does not exist', async () => {
      // ARRANGE
      mockUserRepository.existsBy.mockResolvedValue(false);
      const dto: CreatePostDto = {
        user_id: '99',
        description: 'Post sin usuario',
      };

      // ACT + ASSERT
      await expect(service.create(dto)).rejects.toThrow(
        new NotFoundException('User with id 99 not found'),
      );
      expect(mockPostRepository.save).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when car_id is provided but does not exist (SUP-60)', async () => {
      // ARRANGE
      mockUserRepository.existsBy.mockResolvedValue(true);
      mockCarRepository.findOneBy.mockResolvedValue(null);
      const dto: CreatePostDto = {
        user_id: '7',
        car_id: '888',
        description: 'Post con carro inexistente',
      };

      // ACT + ASSERT
      await expect(service.create(dto)).rejects.toThrow(
        new NotFoundException('Vehicle with id 888 not found'),
      );
      expect(mockPostRepository.save).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException when car_id belongs to another user (SUP-60)', async () => {
      // ARRANGE
      const carOfAnotherUser = buildCar({ id: '10', user_id: '15' }); // Pertenece al user 15
      mockUserRepository.existsBy.mockResolvedValue(true);
      mockCarRepository.findOneBy.mockResolvedValue(carOfAnotherUser);

      const dto: CreatePostDto = {
        user_id: '7', // Intento asociar con usuario 7
        car_id: '10',
        description: 'Post con auto ajeno',
      };

      // ACT + ASSERT
      await expect(service.create(dto)).rejects.toThrow(
        new ForbiddenException(
          'You can only associate posts with your own vehicles',
        ),
      );
      expect(mockPostRepository.save).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when group_id is provided but group does not exist (SUP-72)', async () => {
      // ARRANGE
      mockUserRepository.existsBy.mockResolvedValue(true);
      mockGroupRepository.existsBy.mockResolvedValue(false);

      const dto: CreatePostDto = {
        user_id: '7',
        group_id: '999',
        description: 'Post en grupo inexistente',
      };

      // ACT + ASSERT
      await expect(service.create(dto)).rejects.toThrow(
        new NotFoundException('Group with id 999 not found'),
      );
      expect(mockPostRepository.save).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException when user is not a member of the group (SUP-72)', async () => {
      // ARRANGE
      mockUserRepository.existsBy.mockResolvedValue(true);
      mockGroupRepository.existsBy.mockResolvedValue(true);
      mockGroupMembersRepository.existsBy.mockResolvedValue(false); // No es miembro

      const dto: CreatePostDto = {
        user_id: '7',
        group_id: '44',
        description: 'Post en grupo sin ser miembro',
      };

      // ACT + ASSERT
      await expect(service.create(dto)).rejects.toThrow(
        new ForbiddenException('You must be a group member to participate'),
      );
      expect(mockGroupMembersRepository.existsBy).toHaveBeenCalledWith({
        group_id: '44',
        user_id: '7',
      });
      expect(mockPostRepository.save).not.toHaveBeenCalled();
    });

    it('should create and return post without vehicle or group (SUP-59)', async () => {
      // ARRANGE
      mockUserRepository.existsBy.mockResolvedValue(true);

      const dto: CreatePostDto = {
        user_id: '7',
        description: 'Mi primer post general',
      };
      const entitySaved = buildPost({ id: '100', ...dto });

      mockPostRepository.create.mockReturnValue(dto);
      mockPostRepository.save.mockResolvedValue(entitySaved);
      mockPostRepository.findOne.mockResolvedValue(entitySaved); // findOne(saved.id)

      // ACT
      const result = await service.create(dto);

      // ASSERT
      expect(mockPostRepository.create).toHaveBeenCalledWith(dto);
      expect(mockPostRepository.save).toHaveBeenCalledWith(dto);
      expect(mockPostRepository.findOne).toHaveBeenCalledWith({
        where: { id: '100' },
        relations: { user: true, car: true, group: true, media: true },
      });
      expect(result).toEqual(entitySaved);
    });

    it('should create post associated with own vehicle (SUP-60)', async () => {
      // ARRANGE
      const myCar = buildCar({ id: '10', user_id: '7' });
      mockUserRepository.existsBy.mockResolvedValue(true);
      mockCarRepository.findOneBy.mockResolvedValue(myCar);

      const dto: CreatePostDto = {
        user_id: '7',
        car_id: '10',
        description: 'Post sobre mi Supra',
      };
      const entitySaved = buildPost({ id: '101', ...dto, car: myCar });

      mockPostRepository.create.mockReturnValue(dto);
      mockPostRepository.save.mockResolvedValue(entitySaved);
      mockPostRepository.findOne.mockResolvedValue(entitySaved);

      // ACT
      const result = await service.create(dto);

      // ASSERT
      expect(mockCarRepository.findOneBy).toHaveBeenCalledWith({ id: '10' });
      expect(result).toEqual(entitySaved);
    });

    it('should create post inside group when user is member (SUP-72)', async () => {
      // ARRANGE
      mockUserRepository.existsBy.mockResolvedValue(true);
      mockGroupRepository.existsBy.mockResolvedValue(true);
      mockGroupMembersRepository.existsBy.mockResolvedValue(true);

      const dto: CreatePostDto = {
        user_id: '7',
        group_id: '44',
        description: 'Hola al grupo JDM',
      };
      const entitySaved = buildPost({ id: '102', ...dto });

      mockPostRepository.create.mockReturnValue(dto);
      mockPostRepository.save.mockResolvedValue(entitySaved);
      mockPostRepository.findOne.mockResolvedValue(entitySaved);

      // ACT
      const result = await service.create(dto);

      // ASSERT
      expect(mockGroupRepository.existsBy).toHaveBeenCalledWith({ id: '44' });
      expect(mockGroupMembersRepository.existsBy).toHaveBeenCalledWith({
        group_id: '44',
        user_id: '7',
      });
      expect(result).toEqual(entitySaved);
    });
  });

  describe('findAll', () => {
    it('should return all posts with relations ordered by created_at DESC (SUP-42)', async () => {
      // ARRANGE
      const mockPosts = [buildPost({ id: '1' }), buildPost({ id: '2' })];
      mockPostRepository.find.mockResolvedValue(mockPosts);

      // ACT
      const result = await service.findAll();

      // ASSERT
      expect(mockPostRepository.find).toHaveBeenCalledWith({
        relations: { user: true, car: true, group: true, media: true },
        order: { created_at: 'DESC' },
      });
      expect(result).toEqual(mockPosts);
    });
  });

  describe('findFeed', () => {
    it('should return the requested page with likes, comments and pagination info', async () => {
      // ARRANGE
      const posts = [buildPost({ id: '1' }), buildPost({ id: '2' })];
      mockPostRepository.findAndCount.mockResolvedValue([posts, 25]);
      mockLikesRepository.find.mockResolvedValue([
        { post_id: '1', user_id: '7' },
        { post_id: '1', user_id: '8' },
        { post_id: '2', user_id: '8' },
      ]);
      mockCommentsRepository.find.mockResolvedValue([{ post_id: '2' }]);

      // ACT
      const result = await service.findFeed(2, 10, '7');

      // ASSERT
      // 1. Pidió la página 2: se salta los primeros 10 y trae 10, del más nuevo al más viejo
      expect(mockPostRepository.findAndCount).toHaveBeenCalledWith({
        relations: { user: true, car: true, group: true, media: true },
        order: { created_at: 'DESC', id: 'DESC' },
        skip: 10,
        take: 10,
      });
      // 2. Los likes y comentarios se buscan solo para los posts de esta página
      expect(mockLikesRepository.find).toHaveBeenCalledWith({
        where: { post_id: In(['1', '2']) },
        select: { post_id: true, user_id: true },
      });
      expect(mockCommentsRepository.find).toHaveBeenCalledWith({
        where: { post_id: In(['1', '2']) },
        select: { post_id: true },
      });
      // 3. Cada post trae sus conteos y si el usuario 7 le dio like
      expect(result.data[0]).toMatchObject({
        id: '1',
        likes_count: 2,
        comments_count: 0,
        liked_by_me: true,
      });
      expect(result.data[1]).toMatchObject({
        id: '2',
        likes_count: 1,
        comments_count: 1,
        liked_by_me: false,
      });
      // 4. 25 posts de a 10 -> 3 páginas, y después de la 2 hay más
      expect(result.meta).toEqual({
        page: 2,
        limit: 10,
        total: 25,
        total_pages: 3,
        has_next_page: true,
      });
    });

    it('should say there is no next page on the last page', async () => {
      // ARRANGE
      mockPostRepository.findAndCount.mockResolvedValue([[buildPost({ id: '21' })], 21]);
      mockLikesRepository.find.mockResolvedValue([]);
      mockCommentsRepository.find.mockResolvedValue([]);

      // ACT
      const result = await service.findFeed(3, 10, '7');

      // ASSERT
      expect(result.meta).toEqual({
        page: 3,
        limit: 10,
        total: 21,
        total_pages: 3,
        has_next_page: false,
      });
    });

    it('should not query likes or comments when the page is empty', async () => {
      // ARRANGE
      mockPostRepository.findAndCount.mockResolvedValue([[], 0]);

      // ACT
      const result = await service.findFeed(1, 10, '7');

      // ASSERT
      expect(mockLikesRepository.find).not.toHaveBeenCalled();
      expect(mockCommentsRepository.find).not.toHaveBeenCalled();
      expect(result).toEqual({
        data: [],
        meta: { page: 1, limit: 10, total: 0, total_pages: 0, has_next_page: false },
      });
    });
  });

  describe('findAllByCar', () => {
    it('should throw NotFoundException when car does not exist', async () => {
      // ARRANGE
      mockCarRepository.existsBy.mockResolvedValue(false);

      // ACT + ASSERT
      await expect(service.findAllByCar('99')).rejects.toThrow(
        new NotFoundException('Vehicle with id 99 not found'),
      );
      expect(mockCarRepository.existsBy).toHaveBeenCalledWith({ id: '99' });
      expect(mockPostRepository.find).not.toHaveBeenCalled();
    });

    it('should return posts of the vehicle ordered by created_at DESC', async () => {
      // ARRANGE
      mockCarRepository.existsBy.mockResolvedValue(true);
      const mockPosts = [buildPost({ id: '1', car_id: '10' })];
      mockPostRepository.find.mockResolvedValue(mockPosts);

      // ACT
      const result = await service.findAllByCar('10');

      // ASSERT
      expect(mockPostRepository.find).toHaveBeenCalledWith({
        where: { car_id: '10' },
        relations: { user: true, media: true },
        order: { created_at: 'DESC' },
      });
      expect(result).toEqual(mockPosts);
    });
  });

  describe('findAllByGroup', () => {
    it('should throw NotFoundException when group does not exist', async () => {
      // ARRANGE
      mockGroupRepository.existsBy.mockResolvedValue(false);

      // ACT + ASSERT
      await expect(service.findAllByGroup('88')).rejects.toThrow(
        new NotFoundException('Group with id 88 not found'),
      );
      expect(mockGroupRepository.existsBy).toHaveBeenCalledWith({ id: '88' });
      expect(mockPostRepository.find).not.toHaveBeenCalled();
    });

    it('should return posts of the group ordered by created_at DESC', async () => {
      // ARRANGE
      mockGroupRepository.existsBy.mockResolvedValue(true);
      const mockPosts = [buildPost({ id: '1', group_id: '44' })];
      mockPostRepository.find.mockResolvedValue(mockPosts);

      // ACT
      const result = await service.findAllByGroup('44');

      // ASSERT
      expect(mockPostRepository.find).toHaveBeenCalledWith({
        where: { group_id: '44' },
        relations: { user: true, car: true, media: true },
        order: { created_at: 'DESC' },
      });
      expect(result).toEqual(mockPosts);
    });
  });

  describe('getShareLink', () => {
    it('should throw NotFoundException when post does not exist', async () => {
      // ARRANGE
      mockPostRepository.findOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.getShareLink('99')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should return share link using PUBLIC_APP_URL without trailing slash (SUP-64)', async () => {
      // ARRANGE
      process.env.PUBLIC_APP_URL = 'https://speek.com';
      mockPostRepository.findOne.mockResolvedValue(buildPost({ id: '100' }));

      // ACT
      const result = await service.getShareLink('100');

      // ASSERT
      expect(result).toEqual({ share_url: 'https://speek.com/posts/100' });
    });

    it('should strip trailing slash if PUBLIC_APP_URL ends with /', async () => {
      // ARRANGE
      process.env.PUBLIC_APP_URL = 'https://speek.com/';
      mockPostRepository.findOne.mockResolvedValue(buildPost({ id: '100' }));

      // ACT
      const result = await service.getShareLink('100');

      // ASSERT
      expect(result).toEqual({ share_url: 'https://speek.com/posts/100' });
    });

    it('should use default http://localhost:3000 when PUBLIC_APP_URL is not set (?? fallback)', async () => {
      // ARRANGE
      delete process.env.PUBLIC_APP_URL;
      mockPostRepository.findOne.mockResolvedValue(buildPost({ id: '100' }));

      // ACT
      const result = await service.getShareLink('100');

      // ASSERT
      expect(result).toEqual({ share_url: 'http://localhost:3000/posts/100' });
    });
  });

  describe('findOne', () => {
    it('should throw NotFoundException when post does not exist', async () => {
      // ARRANGE
      mockPostRepository.findOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.findOne('99')).rejects.toThrow(
        new NotFoundException('Post with id 99 not found'),
      );
      expect(mockPostRepository.findOne).toHaveBeenCalledWith({
        where: { id: '99' },
        relations: { user: true, car: true, group: true, media: true },
      });
    });

    it('should return post when it exists', async () => {
      // ARRANGE
      const post = buildPost({ id: '100' });
      mockPostRepository.findOne.mockResolvedValue(post);

      // ACT
      const result = await service.findOne('100');

      // ASSERT
      expect(result).toEqual(post);
    });
  });

  describe('update', () => {
    it('should throw NotFoundException when post does not exist', async () => {
      // ARRANGE
      mockPostRepository.findOne.mockResolvedValue(null);
      const currentUser = buildUser({ id: '7' });

      // ACT + ASSERT
      await expect(
        service.update('100', { description: 'Nuevo texto' }, currentUser),
      ).rejects.toThrow(NotFoundException);
      expect(mockPostRepository.update).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException when user is not the author of the post', async () => {
      // ARRANGE
      const post = buildPost({ id: '100', user_id: '7' });
      mockPostRepository.findOne.mockResolvedValue(post);
      const currentUser = buildUser({ id: '99' }); // Otro usuario

      // ACT + ASSERT
      await expect(
        service.update('100', { description: 'Nuevo texto' }, currentUser),
      ).rejects.toThrow(
        new ForbiddenException('Only the owner can perform this action'),
      );
      expect(mockPostRepository.update).not.toHaveBeenCalled();
    });

    it('should validate vehicle when changing car_id on update', async () => {
      // ARRANGE
      const post = buildPost({ id: '100', user_id: '7', car_id: '10' });
      mockPostRepository.findOne.mockResolvedValue(post);
      mockCarRepository.findOneBy.mockResolvedValue(null); // Nuevo auto 20 no existe
      const currentUser = buildUser({ id: '7' });

      // ACT + ASSERT
      await expect(
        service.update('100', { car_id: '20' }, currentUser),
      ).rejects.toThrow(new NotFoundException('Vehicle with id 20 not found'));
      expect(mockCarRepository.findOneBy).toHaveBeenCalledWith({ id: '20' });
      expect(mockPostRepository.update).not.toHaveBeenCalled();
    });

    it('should validate group when changing group_id on update', async () => {
      // ARRANGE
      const post = buildPost({ id: '100', user_id: '7', group_id: '44' });
      mockPostRepository.findOne.mockResolvedValue(post);
      mockGroupRepository.existsBy.mockResolvedValue(false); // Nuevo grupo 55 no existe
      const currentUser = buildUser({ id: '7' });

      // ACT + ASSERT
      await expect(
        service.update('100', { group_id: '55' }, currentUser),
      ).rejects.toThrow(new NotFoundException('Group with id 55 not found'));
      expect(mockGroupRepository.existsBy).toHaveBeenCalledWith({ id: '55' });
      expect(mockPostRepository.update).not.toHaveBeenCalled();
    });

    it('should update post and return updated version when valid fields are provided', async () => {
      // ARRANGE
      const authorId = '7';
      const oldPost = buildPost({
        id: '100',
        user_id: authorId,
        description: 'Viejo',
      });
      const updatedPost = buildPost({
        id: '100',
        user_id: authorId,
        description: 'Nuevo',
      });
      const currentUser = buildUser({ id: authorId });

      mockPostRepository.findOne
        .mockResolvedValueOnce(oldPost)
        .mockResolvedValueOnce(updatedPost);

      // ACT
      const result = await service.update(
        '100',
        { description: 'Nuevo' },
        currentUser,
      );

      // ASSERT
      expect(mockPostRepository.update).toHaveBeenCalledWith('100', {
        description: 'Nuevo',
      });
      expect(result).toEqual(updatedPost);
    });

    it('should not call repository.update when updatePostDto is empty', async () => {
      // ARRANGE
      const authorId = '7';
      const post = buildPost({ id: '100', user_id: authorId });
      const currentUser = buildUser({ id: authorId });
      mockPostRepository.findOne.mockResolvedValue(post);

      // ACT
      const result = await service.update('100', {}, currentUser);

      // ASSERT
      expect(mockPostRepository.update).not.toHaveBeenCalled();
      expect(result).toEqual(post);
    });
  });

  describe('remove', () => {
    it('should throw NotFoundException when post does not exist', async () => {
      // ARRANGE
      mockPostRepository.findOne.mockResolvedValue(null);
      const currentUser = buildUser({ id: '7' });

      // ACT + ASSERT
      await expect(service.remove('100', currentUser)).rejects.toThrow(
        NotFoundException,
      );
      expect(mockPostRepository.manager.transaction).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException when user is not author and lacks moderate_content permission', async () => {
      // ARRANGE
      const post = buildPost({ id: '100', user_id: '7' });
      mockPostRepository.findOne.mockResolvedValue(post);
      const currentUser = buildUser({ id: '99' }); // Sin permisos

      // ACT + ASSERT
      await expect(service.remove('100', currentUser)).rejects.toThrow(
        new ForbiddenException('Only the owner can perform this action'),
      );
      expect(mockPostRepository.manager.transaction).not.toHaveBeenCalled();
    });

    it('should delete in transactional cascade (Likes, SavedPost, Media, Replies, Comments, Post) when user is author', async () => {
      // ARRANGE
      const authorId = '7';
      const post = buildPost({ id: '100', user_id: authorId });
      mockPostRepository.findOne.mockResolvedValue(post);
      const currentUser = buildUser({ id: authorId });

      // ACT
      const result = await service.remove('100', currentUser);

      // ASSERT
      expect(mockPostRepository.manager.transaction).toHaveBeenCalled();
      expect(mockManager.delete).toHaveBeenNthCalledWith(1, Likes, {
        post_id: '100',
      });
      expect(mockManager.delete).toHaveBeenNthCalledWith(2, SavedPost, {
        post_id: '100',
      });
      expect(mockManager.delete).toHaveBeenNthCalledWith(3, PostMedia, {
        post_id: '100',
      });
      expect(mockManager.delete).toHaveBeenNthCalledWith(4, Comments, {
        post_id: '100',
        parent_comment_id: Not(IsNull()),
      });
      expect(mockManager.delete).toHaveBeenNthCalledWith(5, Comments, {
        post_id: '100',
      });
      expect(mockManager.delete).toHaveBeenNthCalledWith(6, Post, {
        id: '100',
      });
      expect(result).toEqual({ deleted: true });
    });

    it('should delete post when user is a moderator with moderate_content permission', async () => {
      // ARRANGE
      const authorId = '7';
      const post = buildPost({ id: '100', user_id: authorId });
      mockPostRepository.findOne.mockResolvedValue(post);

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
      const result = await service.remove('100', moderatorUser);

      // ASSERT
      expect(mockPostRepository.manager.transaction).toHaveBeenCalled();
      expect(mockManager.delete).toHaveBeenCalledTimes(6);
      expect(result).toEqual({ deleted: true });
    });
  });
});
