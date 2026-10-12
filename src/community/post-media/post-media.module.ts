import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Post, PostMedia } from '../../entities'; // ajusta esta ruta a donde tengas tu carpeta de entities
import { PostMediaController } from './post-media.controller';
import { PostMediaService } from './post-media.service';

@Module({
  imports: [TypeOrmModule.forFeature([PostMedia, Post])],
  controllers: [PostMediaController],
  providers: [PostMediaService],
})
export class PostMediaModule {}
