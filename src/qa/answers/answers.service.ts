import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AnswerLikes } from '../../entities/answerlikes.entity';
import { Answers } from '../../entities/answers.entity';
import { Question } from '../../entities/question.entity';
import { User } from '../../entities/user.entity';
import { withOwnerLabel } from '../owner-label';

import { CreateAnswerDto } from './dto/create-answer.dto';
import { UpdateAnswerDto } from './dto/update-answer.dto';

@Injectable()
export class AnswersService {
  constructor(
    @InjectRepository(Answers)
    private readonly answersRepository: Repository<Answers>,
    @InjectRepository(Question)
    private readonly questionRepository: Repository<Question>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(AnswerLikes)
    private readonly answerLikesRepository: Repository<AnswerLikes>,
  ) {}

  // Busca la pregunta con su vehículo (para saber quién es el dueño); 404 si no existe
  private async findQuestion(questionId: number) {
    // los ids de las tablas son bigint, TypeORM los maneja como string
    const question = await this.questionRepository.findOne({
      where: { id: String(questionId) },
      relations: { car: true },
    });
    if (!question) {
      throw new NotFoundException(`Question with id ${questionId} not found`);
    }
    return question;
  }

  // responder una pregunta (cualquier usuario registrado).
  // La respuesta sale con la etiqueta OWNER si la escribe el dueño del vehículo.
  // Con parentId es la respuesta a otra respuesta: un solo nivel (si responden a una
  // respuesta anidada, queda colgada de la misma respuesta principal)
  async create(createAnswerDto: CreateAnswerDto, currentUser: User) {
    const question = await this.findQuestion(createAnswerDto.questionId);
    const user = currentUser; // quién responde sale del token

    let parentId: string | null = null;
    if (createAnswerDto.parentId) {
      const parent = await this.answersRepository.findOneBy({
        id: String(createAnswerDto.parentId),
      });
      if (!parent) {
        throw new NotFoundException('Answer to reply not found');
      }
      if (parent.question_id !== question.id) {
        throw new BadRequestException(
          'The answer to reply does not belong to this question',
        );
      }
      parentId = parent.parent_id ?? parent.id;
    }

    // question_id y user_id son insert:false -> se asignan con el objeto
    const newAnswer = this.answersRepository.create({
      answer_text: createAnswerDto.answerText,
      parent_id: parentId,
      question,
      user,
    });
    const saved = await this.answersRepository.save(newAnswer);
    return this.findOne(Number(saved.id));
  }

  // Respuestas de una pregunta, de la más vieja a la más nueva
  async findByQuestion(questionId: number) {
    const question = await this.findQuestion(questionId);

    const answers = await this.answersRepository.find({
      where: { question: { id: String(questionId) } },
      relations: { user: true, likes: true },
      order: { created_at: 'ASC' },
    });
    return answers.map((answer) =>
      withOwnerLabel(answer, question.car.user_id),
    );
  }

  // la respuesta con su pregunta (y el vehículo de la pregunta)
  private async findAnswer(id: number) {
    const answer = await this.answersRepository.findOne({
      where: { id: String(id) },
      relations: { user: true, likes: true, question: { car: true } },
    });
    if (!answer) {
      throw new NotFoundException(`Answer with id ${id} not found`);
    }
    return answer;
  }

  async findOne(id: number) {
    const answer = await this.findAnswer(id);
    return withOwnerLabel(answer, answer.question.car.user_id);
  }

  // Edita el texto de la respuesta
  async update(
    id: number,
    updateAnswerDto: UpdateAnswerDto,
    currentUser: User,
  ) {
    const answer = await this.findOne(id);
    // solo quien la escribió la edita
    if (answer.user_id !== currentUser.id) {
      throw new ForbiddenException('Only the owner can perform this action');
    }

    // update() con un objeto vacío lanza error (500): si no llegó nada, se devuelve tal cual
    if (updateAnswerDto.answerText !== undefined) {
      await this.answersRepository.update(id, {
        answer_text: updateAnswerDto.answerText,
      });
    }
    return this.findOne(id);
  }

  // Borra la respuesta y las que le respondieron (los likes se van solos con el FK)
  async remove(id: number, currentUser: User) {
    const answer = await this.findOne(id);
    if (
      answer.user_id !== currentUser.id &&
      !currentUser.role?.role_permissions?.some(
        (rolePermission) => rolePermission.permission.code === 'moderate_content',
      )
    ) {
      throw new ForbiddenException('Only the owner can perform this action');
    }

    // primero las respuestas que cuelgan de esta (si no, quedarían sueltas)
    await this.answersRepository.delete({ parent_id: String(id) });
    await this.answersRepository.delete(id);
    return { id };
  }

  // Dar like a una respuesta (si ya lo tenía, no pasa nada)
  async like(id: number, currentUser: User) {
    await this.findAnswer(id);
    const exists = await this.answerLikesRepository.findOneBy({
      answer_id: String(id),
      user_id: currentUser.id,
    });
    if (!exists) {
      await this.answerLikesRepository.save(
        this.answerLikesRepository.create({
          answer: { id: String(id) },
          user: { id: currentUser.id },
        }),
      );
    }
    return this.likeSummary(id, true);
  }

  // Quitar el like
  async unlike(id: number, currentUser: User) {
    await this.findAnswer(id);
    await this.answerLikesRepository.delete({
      answer_id: String(id),
      user_id: currentUser.id,
    });
    return this.likeSummary(id, false);
  }

  private async likeSummary(id: number, liked: boolean) {
    const likesCount = await this.answerLikesRepository.countBy({
      answer_id: String(id),
    });
    return { answer_id: String(id), liked, likes_count: likesCount };
  }
}
