import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { Public } from '../../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';
import { ParseBigintPipe } from '../common/parse-bigint.pipe';
import { CommentsService } from './comments.service';
import { CreateCommentDto } from './dto/create-comment.dto';
import { UpdateCommentDto } from './dto/update-comment.dto';

@ApiTags('Comments')
@Controller('comments')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  // el autor sale del token
  @ApiOperation({ summary: 'Comment on a post (author from the token)' })
  @Post()
  @Permissions('create_comment')
  create(@Body() createCommentDto: CreateCommentDto, @Req() req: AuthenticatedRequest) {
    return this.commentsService.create({ ...createCommentDto, user_id: req.user!.id });
  }

  @ApiOperation({ summary: 'Comments of a post' })
  @Get('post/:postId')
  @Public()
  findAllByPost(@Param('postId', ParseBigintPipe) postId: string) {
    return this.commentsService.findAllByPost(postId);
  }

  @ApiOperation({ summary: 'Get a comment' })
  @Get(':id')
  @Public()
  findOne(@Param('id', ParseBigintPipe) id: string) {
    return this.commentsService.findOne(id);
  }

  @ApiOperation({ summary: 'Edit my comment' })
  @Patch(':id')
  @Permissions('update_comment')
  update(
    @Param('id', ParseBigintPipe) id: string,
    @Body() updateCommentDto: UpdateCommentDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.commentsService.update(id, updateCommentDto, req.user!);
  }

  @ApiOperation({ summary: 'Delete my comment' })
  @Delete(':id')
  @Permissions('delete_comment')
  remove(@Param('id', ParseBigintPipe) id: string, @Req() req: AuthenticatedRequest) {
    return this.commentsService.remove(id, req.user!);
  }
}
