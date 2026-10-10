import { Module } from '@nestjs/common';
import { FollowersModule } from './followers/followers.module';
import { NotificationsModule } from './notifications/notifications.module';
import { GroupModule } from './group/group.module';
import { GroupMembersModule } from './group-members/group-members.module';

@Module({
  imports: [FollowersModule, NotificationsModule, GroupModule, GroupMembersModule],
})
export class SocialModule {}
