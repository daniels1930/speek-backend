import { Module } from '@nestjs/common';
import { SavedPostService } from './saved-post.service';
import { SavedPostController } from './saved-post.controller';

@Module({
  controllers: [SavedPostController],
  providers: [SavedPostService],
})
export class SavedPostModule {}
