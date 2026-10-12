import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseIntPipe,
  Req,
  UseGuards,
} from '@nestjs/common';

import { Permissions } from '../../auth/decorators/permissions.decorator';
import { Public } from '../../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';

import { AnswersService } from './answers.service';
import { CreateAnswerDto } from './dto/create-answer.dto';
import { UpdateAnswerDto } from './dto/update-answer.dto';

@Controller('answers')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AnswersController {
  constructor(private readonly answersService: AnswersService) {}

  // (si responde el dueño sale con OWNER)
  @Post()
  @Permissions('create_answer')
  create(
    @Body() createAnswerDto: CreateAnswerDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.answersService.create(createAnswerDto, req.user!);
  }

  // OJO: debe ir antes de @Get(':id')
  @Get('question/:questionId')
  @Public()
  findByQuestion(@Param('questionId', ParseIntPipe) questionId: number) {
    return this.answersService.findByQuestion(questionId);
  }

  @Get(':id')
  @Public()
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.answersService.findOne(id);
  }

  @Patch(':id')
  @Permissions('update_answer')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateAnswerDto: UpdateAnswerDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.answersService.update(id, updateAnswerDto, req.user!);
  }

  @Delete(':id')
  @Permissions('delete_answer')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.answersService.remove(id, req.user!);
  }
}
