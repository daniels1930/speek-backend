import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ParseBigintPipe } from '../common/parse-bigint.pipe';
import { CreateSavedPostDto } from './dto/create-saved-post.dto';
import { SavedPostService } from './saved-post.service';

@Controller('saved-post')
export class SavedPostController {
  constructor(private readonly savedPostService: SavedPostService) {}

  @Post()
  create(@Body() dto: CreateSavedPostDto) {
    return this.savedPostService.create(dto);
  }

  @Get('user/:userId')
  findAllByUser(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.savedPostService.findAllByUser(userId);
  }

  @Delete(':userId/:postId')
  remove(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Param('postId', ParseBigintPipe) postId: string,
  ) {
    return this.savedPostService.remove(userId, postId);
  }
}
