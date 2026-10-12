import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FollowersService } from './followers.service';
import { FollowersController } from './followers.controller';
import { Followers } from '../../entities/followers.entity';
import { User } from '../../entities/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Followers, User])],
  controllers: [FollowersController],
  providers: [FollowersService],
})
export class FollowersModule {}