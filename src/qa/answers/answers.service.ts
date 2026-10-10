import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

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
  // La respuesta sale con la etiqueta OWNER si la escribe el dueño del vehículo
  async create(createAnswerDto: CreateAnswerDto, currentUser: User) {
    const question = await this.findQuestion(createAnswerDto.questionId);
    const user = currentUser; // quién responde sale del token

    // question_id y user_id son insert:false -> se asignan con el objeto
    const newAnswer = this.answersRepository.create({
      answer_text: createAnswerDto.answerText,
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
      relations: { user: true },
      order: { created_at: 'ASC' },
    });
    return answers.map((answer) =>
      withOwnerLabel(answer, question.car.user_id),
    );
  }

  async findOne(id: number) {
    const answer = await this.answersRepository.findOne({
      where: { id: String(id) },
      relations: { user: true, question: { car: true } },
    });
    if (!answer) {
      throw new NotFoundException(`Answer with id ${id} not found`);
    }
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

    await this.answersRepository.delete(id);
    return { id };
  }
}
