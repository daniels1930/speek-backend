import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Answers } from '../../entities/answers.entity';
import { Car } from '../../entities/car.entity';
import { Modifications } from '../../entities/modifications.entity';
import { Notifications } from '../../entities/notifications.entity';
import { Question } from '../../entities/question.entity';
import { User } from '../../entities/user.entity';

import { QuestionService } from './question.service';
import { QuestionController } from './question.controller';

@Module({
  // Car y Modifications para validar la pregunta, Notifications para avisar al dueño
  imports: [
    TypeOrmModule.forFeature([
      Question,
      Answers,
      Car,
      User,
      Modifications,
      Notifications,
    ]),
  ],
  controllers: [QuestionController],
  providers: [QuestionService],
})
export class QuestionModule {}
