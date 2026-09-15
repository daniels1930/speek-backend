import { Module } from '@nestjs/common';
import { QaService } from './qa.service';
import { QaController } from './qa.controller';
import { QuestionModule } from './question/question.module';
import { AnswersModule } from './answers/answers.module';

@Module({
  controllers: [QaController],
  providers: [QaService],
  imports: [QuestionModule, AnswersModule],
})
export class QaModule {}
