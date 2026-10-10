import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Post, SavedPost, User } from '../../entities'; // ajusta esta ruta a donde tengas tu carpeta de entities
import { SavedPostController } from './saved-post.controller';
import { SavedPostService } from './saved-post.service';

@Module({
  imports: [TypeOrmModule.forFeature([SavedPost, Post, User])],
  controllers: [SavedPostController],
  providers: [SavedPostService],
})
export class SavedPostModule {}
