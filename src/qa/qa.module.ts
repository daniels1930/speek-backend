import { Module } from '@nestjs/common';
import { QuestionModule } from './question/question.module';
import { AnswersModule } from './answers/answers.module';

@Module({
  imports: [QuestionModule, AnswersModule],
})
export class QaModule {}
