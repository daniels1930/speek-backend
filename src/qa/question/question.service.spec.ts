import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { Answers } from '../../entities/answers.entity';
import { Car, CarType } from '../../entities/car.entity';
import {
  Modifications,
  ModificationStatus,
} from '../../entities/modifications.entity';
import { Notifications } from '../../entities/notifications.entity';
import { Question } from '../../entities/question.entity';
import { User, UserStatus } from '../../entities/user.entity';

import { CreateQuestionDto } from './dto/create-question.dto';
import { QuestionService } from './question.service';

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
  user_id: '15',
  garage_id: null,
  name: 'Mi Miata',
  description: 'Mazda MX-5 NA',
  type: CarType.Carro,
  brand: 'Mazda',
  model: 'Miata MX-5',
  generation: 'NA',
  year: 1994,
  color: 'Classic Red',
  motor: '1.8 BP-ZE',
  potence: '130 HP',
  transmission: 'Manual 5v',
  traction: 'RWD',
  kilometraje: 120000,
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

const buildModification = (
  overrides: Partial<Modifications> = {},
): Modifications => ({
  id: '55',
  created_at: new Date('2026-01-01T00:00:00.000Z'),
  car_id: '10',
  modification_catalog_id: '1',
  name: 'Coilovers BC Racing',
  brand: 'BC Racing',
  install_date: '2026-02-01',
  description: 'BR Series para circuito',
  price: '1200.00',
  status: ModificationStatus.Installed,
  product_id: null,
  car: null as any,
  modification_catalog: {
    id: '1',
    code: 'COILOVERS',
    name: 'Suspensión',
    category: 'Chasis',
    modifications: [],
  },
  product: null,
  photos: [],
  questions: [],
  ...overrides,
});

const buildQuestion = (overrides: Partial<Question> = {}): Question => ({
  id: '100',
  created_at: new Date('2026-01-01T00:00:00.000Z'),
  titulo: '¿Qué dureza de resortes pusiste?',
  question_text: 'Quiero saber si son muy duros para calle.',
  car_id: '10',
  from_user_id: '7',
  modification_id: '55',
  car: buildCar(),
  from_user: buildUser({ id: '7', username: 'car_fanatic' }),
  modification: buildModification(),
  answers: [],
  ...overrides,
});

const buildAnswer = (overrides: Partial<Answers> = {}): Answers => ({
  id: '500',
  created_at: new Date('2026-01-01T00:00:00.000Z'),
  question_id: '100',
  user_id: '15',
  answer_text: 'Llevo 8k adelante y 6k atrás, va perfecto en calle.',
  parent_id: null,
  likes: [],
  question: null as any,
  user: buildUser({ id: '15', username: 'car_owner' }),
  ...overrides,
});

describe('QuestionService', () => {
  let service: QuestionService;

  const mockQuestionRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
  };

  const mockCarRepository = {
    findOneBy: jest.fn(),
  };

  const mockUserRepository = {};

  const mockModificationsRepository = {
    findOneBy: jest.fn(),
  };

  const mockManager = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    delete: jest.fn(),
  };

  const mockDataSource = {
    transaction: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    mockDataSource.transaction.mockImplementation(
      async (cb: (manager: typeof mockManager) => Promise<any>) =>
        cb(mockManager),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuestionService,
        {
          provide: getRepositoryToken(Question),
          useValue: mockQuestionRepository,
        },
        { provide: getRepositoryToken(Car), useValue: mockCarRepository },
        { provide: getRepositoryToken(User), useValue: mockUserRepository },
        {
          provide: getRepositoryToken(Modifications),
          useValue: mockModificationsRepository,
        },
        { provide: DataSource, useValue: mockDataSource },
      ],
    }).compile();

    service = module.get<QuestionService>(QuestionService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should throw NotFoundException when the car does not exist', async () => {
      // ARRANGE
      mockCarRepository.findOneBy.mockResolvedValue(null);
      const dto: CreateQuestionDto = {
        carId: 99,
        titulo: 'Consulta',
        questionText: 'Texto',
      };
      const currentUser = buildUser({ id: '7' });

      // ACT + ASSERT
      await expect(service.create(dto, currentUser)).rejects.toThrow(
        new NotFoundException('Car with id 99 not found'),
      );
      expect(mockCarRepository.findOneBy).toHaveBeenCalledWith({ id: '99' });
      expect(mockDataSource.transaction).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when modificationId is provided but modification does not exist (SUP-36)', async () => {
      // ARRANGE
      const mockCar = buildCar({ id: '10' });
      mockCarRepository.findOneBy.mockResolvedValue(mockCar);
      mockModificationsRepository.findOneBy.mockResolvedValue(null);

      const dto: CreateQuestionDto = {
        carId: 10,
        modificationId: 888,
        titulo: 'Consulta build',
        questionText: 'Texto',
      };
      const currentUser = buildUser({ id: '7' });

      // ACT + ASSERT
      await expect(service.create(dto, currentUser)).rejects.toThrow(
        new NotFoundException('Modification not found'),
      );
      expect(mockModificationsRepository.findOneBy).toHaveBeenCalledWith({
        id: '888',
      });
      expect(mockDataSource.transaction).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException when modification does not belong to the vehicle (SUP-36)', async () => {
      // ARRANGE
      const mockCar = buildCar({ id: '10' });
      const differentCarMod = buildModification({ id: '55', car_id: '99' }); // Pertenece al auto 99, no al 10
      mockCarRepository.findOneBy.mockResolvedValue(mockCar);
      mockModificationsRepository.findOneBy.mockResolvedValue(differentCarMod);

      const dto: CreateQuestionDto = {
        carId: 10,
        modificationId: 55,
        titulo: 'Consulta modificación',
        questionText: 'Texto',
      };
      const currentUser = buildUser({ id: '7' });

      // ACT + ASSERT
      await expect(service.create(dto, currentUser)).rejects.toThrow(
        new BadRequestException(
          'The modification does not belong to this vehicle',
        ),
      );
      expect(mockDataSource.transaction).not.toHaveBeenCalled();
    });

    it('should create question without modification, notify vehicle owner (SUP-35), and return question with labels', async () => {
      // ARRANGE
      const carOwnerId = '15';
      const authorId = '7';
      const mockCar = buildCar({
        id: '10',
        user_id: carOwnerId,
        name: 'Mi Miata',
      });
      const currentUser = buildUser({ id: authorId, username: 'speedy7' });
      const carOwner = buildUser({ id: carOwnerId, notify_questions: true });

      mockCarRepository.findOneBy.mockResolvedValue(mockCar);

      const questionToSave = {
        titulo: 'Duda de escape',
        question_text: '¿Tiene resonador?',
        car: mockCar,
        from_user: currentUser,
        modification: null,
      };
      const savedQuestion = buildQuestion({
        id: '200',
        ...questionToSave,
      });

      mockManager.create
        .mockReturnValueOnce(questionToSave) // creación de Question
        .mockReturnValueOnce({
          user: { id: carOwnerId },
          type: 'question',
          reference_type: 'question',
          reference_id: '200',
          message: 'speedy7 asked a question about your vehicle Mi Miata',
        }); // creación de Notifications

      mockManager.save.mockResolvedValueOnce(savedQuestion); // guarda Question
      mockManager.findOne.mockResolvedValueOnce(carOwner); // busca owner con notify_questions

      mockQuestionRepository.findOne.mockResolvedValue(savedQuestion); // llamado por this.findOne(200)

      const dto: CreateQuestionDto = {
        carId: 10,
        titulo: 'Duda de escape',
        questionText: '¿Tiene resonador?',
      };

      // ACT
      const result = await service.create(dto, currentUser);

      // ASSERT
      expect(mockManager.create).toHaveBeenNthCalledWith(
        1,
        Question,
        questionToSave,
      );
      expect(mockManager.save).toHaveBeenNthCalledWith(1, questionToSave);
      expect(mockManager.findOne).toHaveBeenCalledWith(User, {
        where: { id: carOwnerId },
        select: { id: true, notify_questions: true },
      });
      expect(mockManager.create).toHaveBeenNthCalledWith(2, Notifications, {
        user: { id: carOwnerId },
        type: 'question',
        reference_type: 'question',
        reference_id: '200',
        message: 'speedy7 asked a question about your vehicle Mi Miata',
      });
      expect(mockManager.save).toHaveBeenCalledTimes(2); // Question + Notification
      expect(mockQuestionRepository.findOne).toHaveBeenCalledWith({
        where: { id: '200' },
        relations: {
          car: true,
          from_user: true,
          modification: { modification_catalog: true },
          answers: { user: true, likes: true },
        },
        order: { answers: { created_at: 'ASC' } },
      });
      expect(result).toEqual({
        ...savedQuestion,
        answers: [],
      });
    });

    it('should use car.model when car.name is null in the notification message (SUP-35)', async () => {
      // ARRANGE
      const carOwnerId = '15';
      const authorId = '7';
      const mockCar = buildCar({
        id: '10',
        user_id: carOwnerId,
        name: null,
        model: 'Miata MX-5',
      });
      const currentUser = buildUser({ id: authorId, username: 'speedy7' });
      const carOwner = buildUser({ id: carOwnerId, notify_questions: true });

      mockCarRepository.findOneBy.mockResolvedValue(mockCar);

      const savedQuestion = buildQuestion({
        id: '201',
        car: mockCar,
        from_user: currentUser,
      });
      mockManager.create.mockReturnValueOnce({});
      mockManager.save.mockResolvedValueOnce(savedQuestion);
      mockManager.findOne.mockResolvedValueOnce(carOwner);
      mockQuestionRepository.findOne.mockResolvedValue(savedQuestion);

      // ACT
      await service.create(
        { carId: 10, titulo: 'Pregunta', questionText: 'Detalle' },
        currentUser,
      );

      // ASSERT
      expect(mockManager.create).toHaveBeenNthCalledWith(2, Notifications, {
        user: { id: carOwnerId },
        type: 'question',
        reference_type: 'question',
        reference_id: '201',
        message: 'speedy7 asked a question about your vehicle Miata MX-5',
      });
    });

    it('should create question linked to modification when modificationId is valid (SUP-36)', async () => {
      // ARRANGE
      const mockCar = buildCar({ id: '10', user_id: '15' });
      const mockMod = buildModification({ id: '55', car_id: '10' });
      const currentUser = buildUser({ id: '7' });
      const carOwner = buildUser({ id: '15', notify_questions: false });

      mockCarRepository.findOneBy.mockResolvedValue(mockCar);
      mockModificationsRepository.findOneBy.mockResolvedValue(mockMod);

      const questionToSave = {
        titulo: 'Duda sobre la suspensión',
        question_text: '¿Baja mucho el auto?',
        car: mockCar,
        from_user: currentUser,
        modification: mockMod,
      };
      const savedQuestion = buildQuestion({ id: '202', ...questionToSave });

      mockManager.create.mockReturnValueOnce(questionToSave);
      mockManager.save.mockResolvedValueOnce(savedQuestion);
      mockManager.findOne.mockResolvedValueOnce(carOwner);
      mockQuestionRepository.findOne.mockResolvedValue(savedQuestion);

      const dto: CreateQuestionDto = {
        carId: 10,
        modificationId: 55,
        titulo: 'Duda sobre la suspensión',
        questionText: '¿Baja mucho el auto?',
      };

      // ACT
      await service.create(dto, currentUser);

      // ASSERT
      expect(mockManager.create).toHaveBeenCalledWith(Question, questionToSave);
      expect(mockManager.save).toHaveBeenCalledTimes(1); // Solo la pregunta, sin notificación
    });

    it('should NOT create notification when the author is the vehicle owner (car.user_id === fromUser.id)', async () => {
      // ARRANGE
      const carOwnerId = '15';
      const mockCar = buildCar({ id: '10', user_id: carOwnerId });
      const currentUser = buildUser({ id: carOwnerId }); // El autor es el mismo dueño
      const carOwner = buildUser({ id: carOwnerId, notify_questions: true });

      mockCarRepository.findOneBy.mockResolvedValue(mockCar);
      const savedQuestion = buildQuestion({
        id: '203',
        car: mockCar,
        from_user: currentUser,
      });

      mockManager.create.mockReturnValueOnce({});
      mockManager.save.mockResolvedValueOnce(savedQuestion);
      mockManager.findOne.mockResolvedValueOnce(carOwner);
      mockQuestionRepository.findOne.mockResolvedValue(savedQuestion);

      // ACT
      await service.create(
        { carId: 10, titulo: 'Nota propia', questionText: 'Texto' },
        currentUser,
      );

      // ASSERT
      expect(mockManager.save).toHaveBeenCalledTimes(1); // No guarda notificación
    });

    it('should NOT create notification when the vehicle owner has notify_questions disabled', async () => {
      // ARRANGE
      const carOwnerId = '15';
      const mockCar = buildCar({ id: '10', user_id: carOwnerId });
      const currentUser = buildUser({ id: '7' });
      const carOwner = buildUser({ id: carOwnerId, notify_questions: false }); // Desactivado

      mockCarRepository.findOneBy.mockResolvedValue(mockCar);
      const savedQuestion = buildQuestion({
        id: '204',
        car: mockCar,
        from_user: currentUser,
      });

      mockManager.create.mockReturnValueOnce({});
      mockManager.save.mockResolvedValueOnce(savedQuestion);
      mockManager.findOne.mockResolvedValueOnce(carOwner);
      mockQuestionRepository.findOne.mockResolvedValue(savedQuestion);

      // ACT
      await service.create(
        { carId: 10, titulo: 'Pregunta', questionText: 'Texto' },
        currentUser,
      );

      // ASSERT
      expect(mockManager.save).toHaveBeenCalledTimes(1); // No guarda notificación
    });
  });

  describe('findAll', () => {
    it('should return all questions with car and from_user relations ordered by created_at DESC', async () => {
      // ARRANGE
      const mockQuestions = [
        buildQuestion({ id: '101' }),
        buildQuestion({ id: '102' }),
      ];
      mockQuestionRepository.find.mockResolvedValue(mockQuestions);

      // ACT
      const result = await service.findAll();

      // ASSERT
      expect(mockQuestionRepository.find).toHaveBeenCalledWith({
        relations: { car: true, from_user: true },
        order: { created_at: 'DESC' },
      });
      expect(result).toEqual(mockQuestions);
    });
  });

  describe('findByCar', () => {
    it('should throw NotFoundException when the car does not exist', async () => {
      // ARRANGE
      mockCarRepository.findOneBy.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.findByCar(99)).rejects.toThrow(
        new NotFoundException('Car with id 99 not found'),
      );
      expect(mockQuestionRepository.find).not.toHaveBeenCalled();
    });

    it('should return questions of the car with owner labels attached to answers (SUP-31, SUP-34)', async () => {
      // ARRANGE
      const carOwnerId = '15';
      const mockCar = buildCar({ id: '10', user_id: carOwnerId });
      mockCarRepository.findOneBy.mockResolvedValue(mockCar);

      const answerThirdParty = buildAnswer({ id: '1', user_id: '7' });
      const answerOwner = buildAnswer({ id: '2', user_id: carOwnerId });

      const questionFromDb = buildQuestion({
        id: '100',
        car: mockCar,
        answers: [answerThirdParty, answerOwner],
      });

      mockQuestionRepository.find.mockResolvedValue([questionFromDb]);

      // ACT
      const results = await service.findByCar(10);

      // ASSERT
      expect(mockQuestionRepository.find).toHaveBeenCalledWith({
        where: { car: { id: '10' } },
        relations: {
          car: true,
          from_user: true,
          modification: { modification_catalog: true },
          answers: { user: true, likes: true },
        },
        order: { created_at: 'DESC', answers: { created_at: 'ASC' } },
      });
      expect(results).toHaveLength(1);
      expect(results[0].answers).toEqual([
        {
          ...answerThirdParty,
          is_owner: false,
          label: null,
          likes: undefined,
          likes_count: 0,
          liked_by: [],
        },
        {
          ...answerOwner,
          is_owner: true,
          label: 'OWNER',
          likes: undefined,
          likes_count: 0,
          liked_by: [],
        },
      ]);
    });

    it('should handle questions with undefined answers array gracefully', async () => {
      // ARRANGE
      const mockCar = buildCar({ id: '10', user_id: '15' });
      mockCarRepository.findOneBy.mockResolvedValue(mockCar);

      const questionWithoutAnswers = buildQuestion({ id: '100', car: mockCar });
      delete (questionWithoutAnswers as any).answers; // answers es undefined

      mockQuestionRepository.find.mockResolvedValue([questionWithoutAnswers]);

      // ACT
      const results = await service.findByCar(10);

      // ASSERT
      expect(results[0].answers).toEqual([]);
    });
  });

  describe('findOne', () => {
    it('should throw NotFoundException when the question does not exist', async () => {
      // ARRANGE
      mockQuestionRepository.findOne.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.findOne(99)).rejects.toThrow(
        new NotFoundException('Question with id 99 not found'),
      );
      expect(mockQuestionRepository.findOne).toHaveBeenCalledWith({
        where: { id: '99' },
        relations: {
          car: true,
          from_user: true,
          modification: { modification_catalog: true },
          answers: { user: true, likes: true },
        },
        order: { answers: { created_at: 'ASC' } },
      });
    });

    it('should return the question with labelled answers when it exists', async () => {
      // ARRANGE
      const carOwnerId = '15';
      const mockCar = buildCar({ id: '10', user_id: carOwnerId });
      const answerOwner = buildAnswer({ id: '2', user_id: carOwnerId });
      const questionFromDb = buildQuestion({
        id: '100',
        car: mockCar,
        answers: [answerOwner],
      });
      mockQuestionRepository.findOne.mockResolvedValue(questionFromDb);

      // ACT
      const result = await service.findOne(100);

      // ASSERT
      expect(result.answers).toEqual([
        {
          ...answerOwner,
          is_owner: true,
          label: 'OWNER',
          likes: undefined,
          likes_count: 0,
          liked_by: [],
        },
      ]);
    });
  });

  describe('update', () => {
    it('should throw NotFoundException when question does not exist', async () => {
      // ARRANGE
      mockQuestionRepository.findOne.mockResolvedValue(null);
      const currentUser = buildUser({ id: '7' });

      // ACT + ASSERT
      await expect(
        service.update(100, { titulo: 'Nuevo título' }, currentUser),
      ).rejects.toThrow(NotFoundException);
      expect(mockQuestionRepository.update).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException when user is not the author of the question', async () => {
      // ARRANGE
      const authorId = '7';
      const differentUserId = '99';
      const existingQuestion = buildQuestion({
        id: '100',
        from_user_id: authorId,
      });
      mockQuestionRepository.findOne.mockResolvedValue(existingQuestion);
      const currentUser = buildUser({ id: differentUserId });

      // ACT + ASSERT
      await expect(
        service.update(100, { titulo: 'Nuevo título' }, currentUser),
      ).rejects.toThrow(
        new ForbiddenException('Only the author can edit this question'),
      );
      expect(mockQuestionRepository.update).not.toHaveBeenCalled();
    });

    it('should update titulo and questionText when both are provided and return updated question', async () => {
      // ARRANGE
      const authorId = '7';
      const existingQuestion = buildQuestion({
        id: '100',
        from_user_id: authorId,
        titulo: 'Viejo',
        question_text: 'Viejo texto',
      });
      const updatedQuestion = buildQuestion({
        id: '100',
        from_user_id: authorId,
        titulo: 'Nuevo título',
        question_text: 'Nuevo texto',
      });
      const currentUser = buildUser({ id: authorId });

      mockQuestionRepository.findOne
        .mockResolvedValueOnce(existingQuestion) // primera llamada para validar autor
        .mockResolvedValueOnce(updatedQuestion); // segunda llamada tras actualizar

      // ACT
      const result = await service.update(
        100,
        { titulo: 'Nuevo título', questionText: 'Nuevo texto' },
        currentUser,
      );

      // ASSERT
      expect(mockQuestionRepository.update).toHaveBeenCalledWith(100, {
        titulo: 'Nuevo título',
        question_text: 'Nuevo texto',
      });
      expect(result).toEqual({
        ...updatedQuestion,
        answers: [],
      });
    });

    it('should update only titulo when questionText is undefined', async () => {
      // ARRANGE
      const authorId = '7';
      const existingQuestion = buildQuestion({
        id: '100',
        from_user_id: authorId,
      });
      const currentUser = buildUser({ id: authorId });

      mockQuestionRepository.findOne.mockResolvedValue(existingQuestion);

      // ACT
      await service.update(100, { titulo: 'Solo título' }, currentUser);

      // ASSERT
      expect(mockQuestionRepository.update).toHaveBeenCalledWith(100, {
        titulo: 'Solo título',
      });
    });

    it('should update only questionText when titulo is undefined', async () => {
      // ARRANGE
      const authorId = '7';
      const existingQuestion = buildQuestion({
        id: '100',
        from_user_id: authorId,
      });
      const currentUser = buildUser({ id: authorId });

      mockQuestionRepository.findOne.mockResolvedValue(existingQuestion);

      // ACT
      await service.update(100, { questionText: 'Solo texto' }, currentUser);

      // ASSERT
      expect(mockQuestionRepository.update).toHaveBeenCalledWith(100, {
        question_text: 'Solo texto',
      });
    });

    it('should not call repository.update when updateQuestionDto is empty', async () => {
      // ARRANGE
      const authorId = '7';
      const existingQuestion = buildQuestion({
        id: '100',
        from_user_id: authorId,
      });
      const currentUser = buildUser({ id: authorId });

      mockQuestionRepository.findOne.mockResolvedValue(existingQuestion);

      // ACT
      await service.update(100, {}, currentUser);

      // ASSERT
      expect(mockQuestionRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should throw NotFoundException when question does not exist', async () => {
      // ARRANGE
      mockQuestionRepository.findOne.mockResolvedValue(null);
      const currentUser = buildUser({ id: '7' });

      // ACT + ASSERT
      await expect(service.remove(100, currentUser)).rejects.toThrow(
        NotFoundException,
      );
      expect(mockDataSource.transaction).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException when user is not author and lacks moderate_content permission', async () => {
      // ARRANGE
      const authorId = '7';
      const otherUserId = '99';
      const existingQuestion = buildQuestion({
        id: '100',
        from_user_id: authorId,
      });
      mockQuestionRepository.findOne.mockResolvedValue(existingQuestion);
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
      await expect(service.remove(100, currentUser)).rejects.toThrow(
        new ForbiddenException('Only the owner can perform this action'),
      );
      expect(mockDataSource.transaction).not.toHaveBeenCalled();
    });

    it('should delete answers and question in transaction when user is author', async () => {
      // ARRANGE
      const authorId = '7';
      const existingQuestion = buildQuestion({
        id: '100',
        from_user_id: authorId,
      });
      mockQuestionRepository.findOne.mockResolvedValue(existingQuestion);
      const currentUser = buildUser({ id: authorId });

      // ACT
      const result = await service.remove(100, currentUser);

      // ASSERT
      expect(mockDataSource.transaction).toHaveBeenCalled();
      expect(mockManager.delete).toHaveBeenNthCalledWith(1, Answers, {
        question: { id: '100' },
      });
      expect(mockManager.delete).toHaveBeenNthCalledWith(2, Question, {
        id: '100',
      });
      expect(result).toEqual({ id: 100 });
    });

    it('should delete answers and question in transaction when user is a moderator with moderate_content permission', async () => {
      // ARRANGE
      const authorId = '7';
      const moderatorId = '99';
      const existingQuestion = buildQuestion({
        id: '100',
        from_user_id: authorId,
      });
      mockQuestionRepository.findOne.mockResolvedValue(existingQuestion);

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
      const result = await service.remove(100, moderatorUser);

      // ASSERT
      expect(mockDataSource.transaction).toHaveBeenCalled();
      expect(mockManager.delete).toHaveBeenNthCalledWith(1, Answers, {
        question: { id: '100' },
      });
      expect(mockManager.delete).toHaveBeenNthCalledWith(2, Question, {
        id: '100',
      });
      expect(result).toEqual({ id: 100 });
    });
  });
});
