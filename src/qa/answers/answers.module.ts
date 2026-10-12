import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Answers } from '../../entities/answers.entity';
import { Question } from '../../entities/question.entity';
import { User } from '../../entities/user.entity';

import { AnswersService } from './answers.service';
import { AnswersController } from './answers.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Answers, Question, User])],
  controllers: [AnswersController],
  providers: [AnswersService],
})
export class AnswersModule {}
