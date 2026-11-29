import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AnswerLikes } from '../../entities/answerlikes.entity';
import { Answers } from '../../entities/answers.entity';
import { Question } from '../../entities/question.entity';
import { User } from '../../entities/user.entity';

import { AnswersService } from './answers.service';
import { AnswersController } from './answers.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Answers, AnswerLikes, Question, User])],
  controllers: [AnswersController],
  providers: [AnswersService],
})
export class AnswersModule {}
