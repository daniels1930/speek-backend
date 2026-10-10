import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Likes, Post } from '../../entities'; // ajusta esta ruta a donde tengas tu carpeta de entities
import { LikesController } from './likes.controller';
import { LikesService } from './likes.service';

@Module({
  imports: [TypeOrmModule.forFeature([Likes, Post])],
  controllers: [LikesController],
  providers: [LikesService],
})
export class LikesModule {}
