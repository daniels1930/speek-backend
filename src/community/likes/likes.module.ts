import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Likes, Post, User } from '../../entities'; // ajusta esta ruta a donde tengas tu carpeta de entities
import { LikesController } from './likes.controller';
import { LikesService } from './likes.service';

@Module({
  imports: [TypeOrmModule.forFeature([Likes, Post, User])],
  controllers: [LikesController],
  providers: [LikesService],
})
export class LikesModule {}
