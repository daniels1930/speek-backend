import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ParseBigintPipe } from '../common/parse-bigint.pipe';
import { CreateLikeDto } from './dto/create-like.dto';
import { LikesService } from './likes.service';

@Controller('likes')
export class LikesController {
  constructor(private readonly likesService: LikesService) {}

  @Post()
  create(@Body() dto: CreateLikeDto) {
    return this.likesService.create(dto);
  }

  // Poner o quitar like con un solo botón
  @Post('toggle')
  toggle(@Body() dto: CreateLikeDto) {
    return this.likesService.toggle(dto);
  }

  @Get('post/:postId')
  findAllByPost(@Param('postId', ParseBigintPipe) postId: string) {
    return this.likesService.findAllByPost(postId);
  }

  @Delete(':postId/:userId')
  remove(
    @Param('postId', ParseBigintPipe) postId: string,
    @Param('userId', ParseUUIDPipe) userId: string,
  ) {
    return this.likesService.remove(postId, userId);
  }
}
