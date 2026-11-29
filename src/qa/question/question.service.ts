import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { Answers } from '../../entities/answers.entity';
import { Car } from '../../entities/car.entity';
import { Modifications } from '../../entities/modifications.entity';
import { Notifications } from '../../entities/notifications.entity';
import { Question } from '../../entities/question.entity';
import { User } from '../../entities/user.entity';
import { withOwnerLabel } from '../owner-label';

import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';

@Injectable()
export class QuestionService {
  constructor(
    @InjectRepository(Question)
    private readonly questionRepository: Repository<Question>,
    @InjectRepository(Car)
    private readonly carRepository: Repository<Car>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Modifications)
    private readonly modificationsRepository: Repository<Modifications>,
    private dataSource: DataSource,
  ) {}

  // Busca el vehículo; 404 si no existe
  private async findCar(carId: number) {
    // los ids de las tablas son bigint, TypeORM los maneja como string
    const car = await this.carRepository.findOneBy({ id: String(carId) });
    if (!car) {
      throw new NotFoundException(`Car with id ${carId} not found`);
    }
    return car;
  }

  // Le agrega a cada respuesta de la pregunta la etiqueta OWNER
  private withLabels(question: Question) {
    return {
      ...question,
      answers: (question.answers ?? []).map((answer) =>
        withOwnerLabel(answer, question.car.user_id),
      ),
    };
  }

  // hacer una pregunta sobre un vehículo (cualquier usuario registrado).
  // opcionalmente vinculada a una modificación del build de ESE vehículo.
  // el dueño recibe una notificación (en la misma transacción que la pregunta)
  async create(createQuestionDto: CreateQuestionDto, currentUser: User) {
    const car = await this.findCar(createQuestionDto.carId);
    const fromUser = currentUser; // quién pregunta sale del token

    let modification: Modifications | null = null;
    if (createQuestionDto.modificationId) {
      modification = await this.modificationsRepository.findOneBy({
        id: String(createQuestionDto.modificationId),
      });
      if (!modification) {
        throw new NotFoundException('Modification not found');
      }
      // La modificación tiene que ser del historial de ese mismo vehículo
      if (modification.car_id !== car.id) {
        throw new BadRequestException(
          'The modification does not belong to this vehicle',
        );
      }
    }

    const questionId = await this.dataSource.transaction(async (manager) => {
      // car_id, from_user_id y modification_id son insert:false -> se asignan con el objeto
      const newQuestion = manager.create(Question, {
        titulo: createQuestionDto.titulo,
        question_text: createQuestionDto.questionText,
        car,
        from_user: fromUser,
        modification,
      });
      const saved = await manager.save(newQuestion);

      // El dueño no se notifica a sí mismo, y solo si tiene activado ese aviso
      // notify_questions tiene select: false -> se pide a propósito
      const owner = await manager.findOne(User, {
        where: { id: car.user_id },
        select: { id: true, notify_questions: true },
      });
      if (car.user_id !== fromUser.id && owner?.notify_questions) {
        const notification = manager.create(Notifications, {
          user: { id: car.user_id },
          type: 'question',
          reference_type: 'question',
          reference_id: saved.id,
          message: `${fromUser.username} asked a question about your vehicle ${car.name ?? car.model}`,
        });
        await manager.save(notification);
      }

      return saved.id;
    });

    return this.findOne(Number(questionId));
  }

  findAll() {
    return this.questionRepository.find({
      relations: { car: true, from_user: true },
      order: { created_at: 'DESC' },
    });
  }

  // preguntas de un vehículo (pestaña Questions), con sus respuestas y la etiqueta OWNER
  async findByCar(carId: number) {
    await this.findCar(carId);

    const questions = await this.questionRepository.find({
      where: { car: { id: String(carId) } },
      relations: {
        car: true,
        from_user: true,
        modification: { modification_catalog: true },
        answers: { user: true, likes: true },
      },
      order: { created_at: 'DESC', answers: { created_at: 'ASC' } },
    });
    return questions.map((question) => this.withLabels(question));
  }

  async findOne(id: number) {
    const question = await this.questionRepository.findOne({
      where: { id: String(id) },
      relations: {
        car: true,
        from_user: true,
        modification: { modification_catalog: true },
        answers: { user: true, likes: true },
      },
      order: { answers: { created_at: 'ASC' } },
    });
    if (!question) {
      throw new NotFoundException(`Question with id ${id} not found`);
    }
    return this.withLabels(question);
  }

  // Edita el título o el texto de la pregunta
  async update(
    id: number,
    updateQuestionDto: UpdateQuestionDto,
    currentUser: User,
  ) {
    const question = await this.findOne(id);
    // solo quien la hizo la edita
    if (question.from_user_id !== currentUser.id) {
      throw new ForbiddenException('Only the author can edit this question');
    }

    // update() con un objeto vacío lanza error (500): si no llegó nada, se devuelve tal cual
    const changes: Partial<Question> = {};
    if (updateQuestionDto.titulo !== undefined) {
      changes.titulo = updateQuestionDto.titulo;
    }
    if (updateQuestionDto.questionText !== undefined) {
      changes.question_text = updateQuestionDto.questionText;
    }
    if (Object.keys(changes).length > 0) {
      await this.questionRepository.update(id, changes);
    }
    return this.findOne(id);
  }

  // Elimina la pregunta junto con sus respuestas (si no, el FK de las respuestas da 500)
  async remove(id: number, currentUser: User) {
    const question = await this.findOne(id);
    // quien la hizo o un admin que modera
    if (
      question.from_user_id !== currentUser.id &&
      !currentUser.role?.role_permissions?.some(
        (rolePermission) => rolePermission.permission.code === 'moderate_content',
      )
    ) {
      throw new ForbiddenException('Only the owner can perform this action');
    }

    await this.dataSource.transaction(async (manager) => {
      await manager.delete(Answers, { question: { id: String(id) } });
      await manager.delete(Question, { id: String(id) });
    });
    return { id };
  }
}
