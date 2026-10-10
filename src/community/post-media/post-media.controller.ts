import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ParseBigintPipe } from '../common/parse-bigint.pipe';
import { CreatePostMediaDto } from './dto/create-post-media.dto';
import { PostMediaService } from './post-media.service';

@Controller('post-media')
export class PostMediaController {
  constructor(private readonly postMediaService: PostMediaService) {}

  @Post()
  create(@Body() dto: CreatePostMediaDto) {
    return this.postMediaService.create(dto);
  }

  @Get('post/:postId')
  findAllByPost(@Param('postId', ParseBigintPipe) postId: string) {
    return this.postMediaService.findAllByPost(postId);
  }

  // DELETE /post-media/5?user_id=<uuid>   (con JWT: el user_id sale de req.user.id)
  @Delete(':id')
  remove(@Param('id', ParseBigintPipe) id: string, @Query('user_id', ParseUUIDPipe) userId: string) {
    return this.postMediaService.remove(id, userId);
  }
}
