import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Car, Group, GroupMembers, Post, User } from '../../entities';
import { PostService } from './post.service';
import { PostController } from './post.controller';

@Module({
  // Car, Group, GroupMembers y User: para validar el vehículo y la membresía del grupo
  imports: [TypeOrmModule.forFeature([Post, User, Car, Group, GroupMembers])],
  controllers: [PostController],
  providers: [PostService],
  exports: [PostService],
})
export class PostModule {}
