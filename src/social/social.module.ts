import { Module } from '@nestjs/common';
import { SocialService } from './social.service';
import { SocialController } from './social.controller';
import { FollowersModule } from './followers/followers.module';
import { NotificationsModule } from './notifications/notifications.module';
import { GroupModule } from './group/group.module';
import { GroupMembersModule } from './group-members/group-members.module';

@Module({
  controllers: [SocialController],
  providers: [SocialService],
  imports: [FollowersModule, NotificationsModule, GroupModule, GroupMembersModule],
})
export class SocialModule {}
