import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Comments, GroupMembers, Post, User } from '../../entities';
import { CommentsService } from './comments.service';
import { CommentsController } from './comments.controller';

@Module({
  // Post, User y GroupMembers: para validar el post, el autor y la membresía del grupo
  imports: [TypeOrmModule.forFeature([Comments, Post, User, GroupMembers])],
  controllers: [CommentsController],
  providers: [CommentsService],
})
export class CommentsModule {}
