import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { AnswerLikes } from '../../entities/answerlikes.entity';
import { Answers } from '../../entities/answers.entity';
import { Car, CarType } from '../../entities/car.entity';
import { Question } from '../../entities/question.entity';
import { User, UserStatus } from '../../entities/user.entity';

import { AnswersService } from './answers.service';
import { CreateAnswerDto } from './dto/create-answer.dto';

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
  user_id: '1',
  garage_id: null,
  name: 'Project Car',
  description: 'Track tool',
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

const buildQuestion = (overrides: Partial<Question> = {}): Question => ({
  id: '100',
  created_at: new Date('2026-01-01T00:00:00.000Z'),
  titulo: 'Duda sobre aceite',
  question_text: '¿Qué viscosidad recomiendan para pista?',
  car_id: '10',
  from_user_id: '1',
  modification_id: null,
  car: buildCar(),
  from_user: buildUser(),
  modification: null,
  answers: [],
  ...overrides,
});

const buildAnswer = (overrides: Partial<Answers> = {}): Answers => ({
  id: '500',
  created_at: new Date('2026-01-01T00:00:00.000Z'),
  question_id: '100',
  user_id: '2',
  answer_text: 'Recomiendo 10W-60 si vas a circuito.',
  parent_id: null,
  likes: [],
  question: buildQuestion(),
  user: buildUser({ id: '2', username: 'mechanic2' }),
  ...overrides,
});

describe('AnswersService', () => {
  let service: AnswersService;

  const mockAnswersRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    findOneBy: jest.fn(),
  };

  const mockAnswerLikesRepository = {
    findOneBy: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    delete: jest.fn(),
    countBy: jest.fn(),
  };

  const mockQuestionRepository = {
    findOne: jest.fn(),
  };

  const mockUserRepository = {};

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnswersService,
        {
          provide: getRepositoryToken(Answers),
          useValue: mockAnswersRepository,
        },
        {
          provide: getRepositoryToken(Question),
          useValue: mockQuestionRepository,
        },
        { provide: getRepositoryToken(User), useValue: mockUserRepository },
        {
          provide: getRepositoryToken(AnswerLikes),
          useValue: mockAnswerLikesRepository,
        },
      ],
    }).compile();

    service = module.get<AnswersService>(AnswersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should throw NotFoundException when question does not exist', async () => {
      // ARRANGE
      mockQuestionRepository.findOne.mockResolvedValue(null);
      const dto: CreateAnswerDto = { questionId: 77, answerText: 'Respuesta' };
      const currentUser = buildUser({ id: '5' });

      // ACT + ASSERT
      await expect(service.create(dto, currentUser)).rejects.toThrow(
        new NotFoundException('Question with id 77 not found'),
      );
      expect(mockQuestionRepository.findOne).toHaveBeenCalledWith({
        where: { id: '77' },
        relations: { car: true },
      });
      expect(mockAnswersRepository.create).not.toHaveBeenCalled();
      expect(mockAnswersRepository.save).not.toHaveBeenCalled();
    });

    it('should create an answer from a non-owner user with label: null and is_owner: false', async () => {
      // ARRANGE
      const carOwnerId = '15';
      const authorId = '7';
      const mockCar = buildCar({ id: '33', user_id: carOwnerId });
      const mockQuestion = buildQuestion({
        id: '77',
        car_id: '33',
        car: mockCar,
      });
      const currentUser = buildUser({ id: authorId, username: 'guest_user' });
      const dto: CreateAnswerDto = { questionId: 77, answerText: 'Usa 10W-60' };

      const entityCreated = {
        answer_text: 'Usa 10W-60',
        parent_id: null,
        question: mockQuestion,
        user: currentUser,
      };
      const entitySaved: Answers = buildAnswer({
        id: '88',
        answer_text: 'Usa 10W-60',
        question_id: '77',
        user_id: authorId,
        user: currentUser,
        question: mockQuestion,
      });

      mockQuestionRepository.findOne.mockResolvedValue(mockQuestion);
      mockAnswersRepository.create.mockReturnValue(entityCreated);
      mockAnswersRepository.save.mockResolvedValue(entitySaved);
      mockAnswersRepository.findOne.mockResolvedValue(entitySaved);

      // ACT
      const result = await service.create(dto, currentUser);

      // ASSERT
      expect(mockQuestionRepository.findOne).toHaveBeenCalledWith({
        where: { id: '77' },
        relations: { car: true },
      });
      expect(mockAnswersRepository.create).toHaveBeenCalledWith(entityCreated);
      expect(mockAnswersRepository.save).toHaveBeenCalledWith(entityCreated);
      expect(mockAnswersRepository.findOne).toHaveBeenCalledWith({
        where: { id: '88' },
        relations: { user: true, likes: true, question: { car: true } },
      });
      expect(result).toEqual({
        ...entitySaved,
        is_owner: false,
        label: null,
        likes: undefined,
        likes_count: 0,
        liked_by: [],
      });
    });

    it('should create an answer from the vehicle owner with label: "OWNER" and is_owner: true (SUP-34)', async () => {
      // ARRANGE
      const carOwnerId = '15';
      const mockCar = buildCar({ id: '33', user_id: carOwnerId });
      const mockQuestion = buildQuestion({
        id: '77',
        car_id: '33',
        car: mockCar,
      });
      const currentUser = buildUser({ id: carOwnerId, username: 'car_owner' });
      const dto: CreateAnswerDto = {
        questionId: 77,
        answerText: 'Soy el dueño, uso Motul 300V',
      };

      const entityCreated = {
        answer_text: 'Soy el dueño, uso Motul 300V',
        question: mockQuestion,
        user: currentUser,
      };
      const entitySaved: Answers = buildAnswer({
        id: '99',
        answer_text: 'Soy el dueño, uso Motul 300V',
        question_id: '77',
        user_id: carOwnerId,
        user: currentUser,
        question: mockQuestion,
      });

      mockQuestionRepository.findOne.mockResolvedValue(mockQuestion);
      mockAnswersRepository.create.mockReturnValue(entityCreated);
      mockAnswersRepository.save.mockResolvedValue(entitySaved);
      mockAnswersRepository.findOne.mockResolvedValue(entitySaved);

      // ACT
      const result = await service.create(dto, currentUser);

      // ASSERT
      expect(result).toEqual({
        ...entitySaved,
        is_owner: true,
        label: 'OWNER',
        likes: undefined,
        likes_count: 0,
        liked_by: [],
      });
    });
  });

  describe('findByQuestion', () => {
    it('should throw NotFoundException when question does not exist', async () => {
      // ARRANGE
      mockQuestionRepository.findOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.findByQuestion(42)).rejects.toThrow(
        new NotFoundException('Question with id 42 not found'),
      );
      expect(mockQuestionRepository.findOne).toHaveBeenCalledWith({
        where: { id: '42' },
        relations: { car: true },
      });
      expect(mockAnswersRepository.find).not.toHaveBeenCalled();
    });

    it('should return answers ordered by created_at ASC with owner labels correctly assigned', async () => {
      // ARRANGE
      const carOwnerId = '15';
      const mockCar = buildCar({ id: '33', user_id: carOwnerId });
      const mockQuestion = buildQuestion({ id: '42', car: mockCar });

      const answerFromThirdParty = buildAnswer({
        id: '1',
        user_id: '7',
        answer_text: 'Respuesta de usuario normal',
      });
      const answerFromOwner = buildAnswer({
        id: '2',
        user_id: carOwnerId,
        answer_text: 'Respuesta del dueño',
      });

      mockQuestionRepository.findOne.mockResolvedValue(mockQuestion);
      mockAnswersRepository.find.mockResolvedValue([
        answerFromThirdParty,
        answerFromOwner,
      ]);

      // ACT
      const results = await service.findByQuestion(42);

      // ASSERT
      expect(mockAnswersRepository.find).toHaveBeenCalledWith({
        where: { question: { id: '42' } },
        relations: { user: true, likes: true },
        order: { created_at: 'ASC' },
      });
      expect(results).toHaveLength(2);
      expect(results[0]).toEqual({
        ...answerFromThirdParty,
        is_owner: false,
        label: null,
        likes: undefined,
        likes_count: 0,
        liked_by: [],
      });
      expect(results[1]).toEqual({
        ...answerFromOwner,
        is_owner: true,
        label: 'OWNER',
        likes: undefined,
        likes_count: 0,
        liked_by: [],
      });
    });
  });

  describe('findOne', () => {
    it('should throw NotFoundException when answer does not exist', async () => {
      // ARRANGE
      mockAnswersRepository.findOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.findOne(55)).rejects.toThrow(
        new NotFoundException('Answer with id 55 not found'),
      );
      expect(mockAnswersRepository.findOne).toHaveBeenCalledWith({
        where: { id: '55' },
        relations: { user: true, likes: true, question: { car: true } },
      });
    });

    it('should return answer with label: null when author is not car owner', async () => {
      // ARRANGE
      const carOwnerId = '15';
      const authorId = '7';
      const mockCar = buildCar({ id: '33', user_id: carOwnerId });
      const mockQuestion = buildQuestion({ id: '42', car: mockCar });
      const mockAnswer = buildAnswer({
        id: '55',
        user_id: authorId,
        question: mockQuestion,
      });
      mockAnswersRepository.findOne.mockResolvedValue(mockAnswer);

      // ACT
      const result = await service.findOne(55);

      // ASSERT
      expect(result).toEqual({
        ...mockAnswer,
        is_owner: false,
        label: null,
        likes: undefined,
        likes_count: 0,
        liked_by: [],
      });
    });

    it('should return answer with label: "OWNER" when author is car owner', async () => {
      // ARRANGE
      const carOwnerId = '15';
      const mockCar = buildCar({ id: '33', user_id: carOwnerId });
      const mockQuestion = buildQuestion({ id: '42', car: mockCar });
      const mockAnswer = buildAnswer({
        id: '55',
        user_id: carOwnerId,
        question: mockQuestion,
      });
      mockAnswersRepository.findOne.mockResolvedValue(mockAnswer);

      // ACT
      const result = await service.findOne(55);

      // ASSERT
      expect(result).toEqual({
        ...mockAnswer,
        is_owner: true,
        label: 'OWNER',
        likes: undefined,
        likes_count: 0,
        liked_by: [],
      });
    });
  });

  describe('update', () => {
    it('should throw NotFoundException when answer to update does not exist', async () => {
      // ARRANGE
      mockAnswersRepository.findOne.mockResolvedValue(null);
      const currentUser = buildUser({ id: '7' });

      // ACT + ASSERT
      await expect(
        service.update(88, { answerText: 'Nuevo texto' }, currentUser),
      ).rejects.toThrow(NotFoundException);
      expect(mockAnswersRepository.update).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException when current user is not the author of the answer', async () => {
      // ARRANGE
      const authorId = '7';
      const differentUserId = '99';
      const existingAnswer = buildAnswer({ id: '88', user_id: authorId });
      mockAnswersRepository.findOne.mockResolvedValue(existingAnswer);
      const currentUser = buildUser({ id: differentUserId });

      // ACT + ASSERT
      await expect(
        service.update(88, { answerText: 'Nuevo texto' }, currentUser),
      ).rejects.toThrow(
        new ForbiddenException('Only the owner can perform this action'),
      );
      expect(mockAnswersRepository.update).not.toHaveBeenCalled();
    });

    it('should update answer_text and return the updated answer when answerText is provided', async () => {
      // ARRANGE
      const authorId = '7';
      const existingAnswer = buildAnswer({
        id: '88',
        user_id: authorId,
        answer_text: 'Viejo texto',
      });
      const updatedAnswer = buildAnswer({
        id: '88',
        user_id: authorId,
        answer_text: 'Nuevo texto',
      });
      const currentUser = buildUser({ id: authorId });

      mockAnswersRepository.findOne
        .mockResolvedValueOnce(existingAnswer) // primera llamada para verificar dueño
        .mockResolvedValueOnce(updatedAnswer); // segunda llamada tras actualizar

      // ACT
      const result = await service.update(
        88,
        { answerText: 'Nuevo texto' },
        currentUser,
      );

      // ASSERT
      expect(mockAnswersRepository.update).toHaveBeenCalledWith(88, {
        answer_text: 'Nuevo texto',
      });
      expect(result).toEqual({
        ...updatedAnswer,
        is_owner: false,
        label: null,
        likes: undefined,
        likes_count: 0,
        liked_by: [],
      });
    });

    it('should not call repository.update when answerText is undefined', async () => {
      // ARRANGE
      const authorId = '7';
      const existingAnswer = buildAnswer({ id: '88', user_id: authorId });
      const currentUser = buildUser({ id: authorId });

      mockAnswersRepository.findOne.mockResolvedValue(existingAnswer);

      // ACT
      const result = await service.update(88, {}, currentUser);

      // ASSERT
      expect(mockAnswersRepository.update).not.toHaveBeenCalled();
      expect(result).toEqual({
        ...existingAnswer,
        is_owner: false,
        label: null,
        likes: undefined,
        likes_count: 0,
        liked_by: [],
      });
    });
  });

  describe('remove', () => {
    it('should throw NotFoundException when answer to delete does not exist', async () => {
      // ARRANGE
      mockAnswersRepository.findOne.mockResolvedValue(null);
      const currentUser = buildUser({ id: '7' });

      // ACT + ASSERT
      await expect(service.remove(88, currentUser)).rejects.toThrow(
        NotFoundException,
      );
      expect(mockAnswersRepository.delete).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException when user is not author and lacks moderate_content permission', async () => {
      // ARRANGE
      const authorId = '7';
      const otherUserId = '99';
      const existingAnswer = buildAnswer({ id: '88', user_id: authorId });
      mockAnswersRepository.findOne.mockResolvedValue(existingAnswer);
      const currentUser = buildUser({
        id: otherUserId,
        role: {
          id: '1',
          created_at: new Date(),
          role_name: 'user',
          users: [],
          role_permissions: [],
        },
      });

      // ACT + ASSERT
      await expect(service.remove(88, currentUser)).rejects.toThrow(
        new ForbiddenException('Only the owner can perform this action'),
      );
      expect(mockAnswersRepository.delete).not.toHaveBeenCalled();
    });

    it('should delete the answer when current user is the author', async () => {
      // ARRANGE
      const authorId = '7';
      const existingAnswer = buildAnswer({ id: '88', user_id: authorId });
      mockAnswersRepository.findOne.mockResolvedValue(existingAnswer);
      mockAnswersRepository.delete.mockResolvedValue({ affected: 1 });
      const currentUser = buildUser({ id: authorId });

      // ACT
      const result = await service.remove(88, currentUser);

      // ASSERT
      expect(mockAnswersRepository.delete).toHaveBeenCalledWith(88);
      expect(result).toEqual({ id: 88 });
    });

    it('should delete the answer when current user is a moderator with moderate_content permission', async () => {
      // ARRANGE
      const authorId = '7';
      const moderatorId = '99';
      const existingAnswer = buildAnswer({ id: '88', user_id: authorId });
      mockAnswersRepository.findOne.mockResolvedValue(existingAnswer);
      mockAnswersRepository.delete.mockResolvedValue({ affected: 1 });

      const moderatorUser = buildUser({
        id: moderatorId,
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
      const result = await service.remove(88, moderatorUser);

      // ASSERT
      expect(mockAnswersRepository.delete).toHaveBeenCalledWith(88);
      expect(result).toEqual({ id: 88 });
    });
  });

  describe('replies', () => {
    it('should hang a reply to a nested answer from the same root answer', async () => {
      // ARRANGE: la pregunta 100 y una respuesta 501 que ya responde a la 500
      const question = buildQuestion({ id: '100' });
      mockQuestionRepository.findOne.mockResolvedValue(question);
      mockAnswersRepository.findOneBy.mockResolvedValue(
        buildAnswer({ id: '501', question_id: '100', parent_id: '500' }),
      );
      mockAnswersRepository.create.mockImplementation((data) => data);
      mockAnswersRepository.save.mockResolvedValue({ id: '502' });
      mockAnswersRepository.findOne.mockResolvedValue(
        buildAnswer({ id: '502', parent_id: '500', question }),
      );

      // ACT
      await service.create(
        { questionId: 100, answerText: 'Same here', parentId: 501 },
        buildUser({ id: '3' }),
      );

      // ASSERT: queda colgada de la 500, no de la 501
      expect(mockAnswersRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ parent_id: '500' }),
      );
    });

    it('should reject a reply to an answer of another question', async () => {
      mockQuestionRepository.findOne.mockResolvedValue(
        buildQuestion({ id: '100' }),
      );
      mockAnswersRepository.findOneBy.mockResolvedValue(
        buildAnswer({ id: '900', question_id: '999' }),
      );

      await expect(
        service.create(
          { questionId: 100, answerText: 'Hi', parentId: 900 },
          buildUser({ id: '3' }),
        ),
      ).rejects.toThrow(BadRequestException);
      expect(mockAnswersRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('likes', () => {
    it('should like an answer once and return the new count', async () => {
      mockAnswersRepository.findOne.mockResolvedValue(
        buildAnswer({ id: '88' }),
      );
      mockAnswerLikesRepository.findOneBy.mockResolvedValue(null);
      mockAnswerLikesRepository.create.mockImplementation((data) => data);
      mockAnswerLikesRepository.countBy.mockResolvedValue(1);

      const result = await service.like(88, buildUser({ id: '3' }));

      expect(mockAnswerLikesRepository.save).toHaveBeenCalledTimes(1);
      expect(result).toEqual({ answer_id: '88', liked: true, likes_count: 1 });
    });

    it('should not save a second like from the same user', async () => {
      mockAnswersRepository.findOne.mockResolvedValue(
        buildAnswer({ id: '88' }),
      );
      mockAnswerLikesRepository.findOneBy.mockResolvedValue({ id: '1' });
      mockAnswerLikesRepository.countBy.mockResolvedValue(1);

      await service.like(88, buildUser({ id: '3' }));

      expect(mockAnswerLikesRepository.save).not.toHaveBeenCalled();
    });

    it('should remove my like and return the new count', async () => {
      mockAnswersRepository.findOne.mockResolvedValue(
        buildAnswer({ id: '88' }),
      );
      mockAnswerLikesRepository.countBy.mockResolvedValue(0);

      const result = await service.unlike(88, buildUser({ id: '3' }));

      expect(mockAnswerLikesRepository.delete).toHaveBeenCalledWith({
        answer_id: '88',
        user_id: '3',
      });
      expect(result).toEqual({ answer_id: '88', liked: false, likes_count: 0 });
    });
  });
});
