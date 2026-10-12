import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Car } from '../../entities/car.entity';
import { Followers } from '../../entities/followers.entity';
import { GroupMembers } from '../../entities/groupmembers.entity';
import { Post } from '../../entities/post.entity';
import { Roles } from '../../entities/roles.entity';
import { User } from '../../entities/user.entity';

import { UserService } from './user.service';
import { UserController } from './user.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Roles, Car, Post, GroupMembers, Followers]),
  ],
  controllers: [UserController],
  providers: [UserService],
  exports: [UserService],
})
export class UserModule {}
