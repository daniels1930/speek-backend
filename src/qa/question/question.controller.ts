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
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { Permissions } from '../../auth/decorators/permissions.decorator';
import { Public } from '../../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';

import { QuestionService } from './question.service';
import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';

// Las preguntas se leen públicamente (pestaña Questions); preguntar pide cuenta
@ApiTags('Questions')
@Controller('question')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class QuestionController {
  constructor(private readonly questionService: QuestionService) {}

  @ApiOperation({ summary: 'Ask a question about a vehicle' })
  @Post()
  @Permissions('create_question')
  create(
    @Body() createQuestionDto: CreateQuestionDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.questionService.create(createQuestionDto, req.user!);
  }

  @ApiOperation({ summary: 'List questions' })
  @Get()
  @Public()
  findAll() {
    return this.questionService.findAll();
  }

  // OJO: debe ir antes de @Get(':id')
  // pestaña Questions del perfil del vehículo
  @ApiOperation({ summary: 'Questions of a vehicle' })
  @Get('car/:carId')
  @Public()
  findByCar(@Param('carId', ParseIntPipe) carId: number) {
    return this.questionService.findByCar(carId);
  }

  @ApiOperation({ summary: 'Get a question' })
  @Get(':id')
  @Public()
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.questionService.findOne(id);
  }

  @ApiOperation({ summary: 'Edit my question' })
  @Patch(':id')
  @Permissions('update_question')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateQuestionDto: UpdateQuestionDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.questionService.update(id, updateQuestionDto, req.user!);
  }

  @ApiOperation({ summary: 'Delete my question' })
  @Delete(':id')
  @Permissions('delete_question')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.questionService.remove(id, req.user!);
  }
}
