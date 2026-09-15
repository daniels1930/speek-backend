import { Module } from '@nestjs/common';
import { CommunityService } from './community.service';
import { CommunityController } from './community.controller';
import { PostModule } from './post/post.module';
import { PostMediaModule } from './post-media/post-media.module';
import { CommentsModule } from './comments/comments.module';
import { LikesModule } from './likes/likes.module';
import { SavedPostModule } from './saved-post/saved-post.module';

@Module({
  controllers: [CommunityController],
  providers: [CommunityService],
  imports: [PostModule, PostMediaModule, CommentsModule, LikesModule, SavedPostModule],
})
export class CommunityModule {}
