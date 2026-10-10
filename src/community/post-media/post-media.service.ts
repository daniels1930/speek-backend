import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Post, PostMedia } from '../../entities'; // ajusta esta ruta a donde tengas tu carpeta de entities
import { assertPostExists } from '../common/assert-post-exists';
import { CreatePostMediaDto } from './dto/create-post-media.dto';

@Injectable()
export class PostMediaService {
  constructor(
    @InjectRepository(PostMedia)
    private readonly postMediaRepository: Repository<PostMedia>,
    @InjectRepository(Post)
    private readonly postRepository: Repository<Post>,
  ) {}

  async create(dto: CreatePostMediaDto) {
    const post = await this.postRepository.findOne({ where: { id: dto.post_id } });

    if (!post) {
      throw new NotFoundException(`Post ${dto.post_id} no encontrado`);
    }

    if (post.user_id !== dto.user_id) {
      throw new ForbiddenException('Solo el autor puede agregar archivos a esta publicación');
    }

    // Columna FK con insert:false -> la relación se asigna con el objeto
    return this.postMediaRepository.save(
      this.postMediaRepository.create({
        media_url: dto.media_url,
        media_type: dto.media_type,
        post: { id: post.id },
      }),
    );
  }

  async findAllByPost(postId: string) {
    await assertPostExists(this.postRepository, postId);

    return this.postMediaRepository.find({
      where: { post_id: postId },
      order: { id: 'ASC' },
    });
  }

  async remove(id: string, userId: string) {
    const media = await this.postMediaRepository.findOne({
      where: { id },
      relations: { post: true },
    });

    if (!media) {
      throw new NotFoundException(`Media ${id} no encontrada`);
    }

    if (media.post.user_id !== userId) {
      throw new ForbiddenException('Solo el autor puede quitar archivos de esta publicación');
    }

    await this.postMediaRepository.remove(media);
    return { deleted: true };
  }
}
