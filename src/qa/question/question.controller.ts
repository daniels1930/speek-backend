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

import { QuestionService } from './question.service';
import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';

// Las preguntas se leen públicamente (pestaña Questions); preguntar pide cuenta
@Controller('question')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class QuestionController {
  constructor(private readonly questionService: QuestionService) {}

  @Post()
  @Permissions('create_question')
  create(
    @Body() createQuestionDto: CreateQuestionDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.questionService.create(createQuestionDto, req.user!);
  }

  @Get()
  @Public()
  findAll() {
    return this.questionService.findAll();
  }

  // OJO: debe ir antes de @Get(':id')
  // pestaña Questions del perfil del vehículo
  @Get('car/:carId')
  @Public()
  findByCar(@Param('carId', ParseIntPipe) carId: number) {
    return this.questionService.findByCar(carId);
  }

  @Get(':id')
  @Public()
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.questionService.findOne(id);
  }

  @Patch(':id')
  @Permissions('update_question')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateQuestionDto: UpdateQuestionDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.questionService.update(id, updateQuestionDto, req.user!);
  }

  @Delete(':id')
  @Permissions('delete_question')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.questionService.remove(id, req.user!);
  }
}
