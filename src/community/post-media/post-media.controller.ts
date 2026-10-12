import { Body, Controller, Delete, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { Public } from '../../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';
import { ParseBigintPipe } from '../common/parse-bigint.pipe';
import { CreatePostMediaDto } from './dto/create-post-media.dto';
import { PostMediaService } from './post-media.service';

// fotos y videos de una publicación. Solo el autor del post las agrega o quita
@ApiTags('Post media')
@Controller('post-media')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class PostMediaController {
  constructor(private readonly postMediaService: PostMediaService) {}

  @ApiOperation({ summary: 'Add a photo or video to my post' })
  @Post()
  @Permissions('manage_post_media')
  create(@Body() dto: CreatePostMediaDto, @Req() req: AuthenticatedRequest) {
    return this.postMediaService.create({ ...dto, user_id: req.user!.id });
  }

  @ApiOperation({ summary: 'Media of a post' })
  @Get('post/:postId')
  @Public()
  findAllByPost(@Param('postId', ParseBigintPipe) postId: string) {
    return this.postMediaService.findAllByPost(postId);
  }

  @ApiOperation({ summary: 'Remove media from my post' })
  @Delete(':id')
  @Permissions('manage_post_media')
  remove(@Param('id', ParseBigintPipe) id: string, @Req() req: AuthenticatedRequest) {
    return this.postMediaService.remove(id, req.user!.id);
  }
}
