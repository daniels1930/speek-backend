import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Car, Comments, Group, GroupMembers, Likes, Post, User } from '../../entities';
import { PostService } from './post.service';
import { PostController } from './post.controller';

@Module({
  // Car, Group, GroupMembers y User: para validar el vehículo y la membresía del grupo
  // Likes y Comments: para los conteos del feed
  imports: [TypeOrmModule.forFeature([Post, User, Car, Group, GroupMembers, Likes, Comments])],
  controllers: [PostController],
  providers: [PostService],
  exports: [PostService],
})
export class PostModule {}
